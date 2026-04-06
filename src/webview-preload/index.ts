import { ipcRenderer } from 'electron'

const HOST_CHANNEL = 'mflow:webview-net'
const BRIDGE_SOURCE = 'mflow:webview-bridge'
const INJECT_FLAG = '__MFlowMainWorldHookInstalled__'

type RuntimePayload =
  | {
      type: 'preload-ready'
      href: string
      ua: string
      capturedAt: number
    }
  | {
      type: 'debug'
      message: string
      extra?: any
      capturedAt: number
    }
  | {
      type: 'request-headers'
      requestUrl: string
      method: string
      headers: Record<string, string>
      capturedAt: number
    }
  | {
      type: 'scramble-seed'
      seed: string
      href: string
      capturedAt: number
    }
  | {
      type: 'restore-map'
      requestUrl?: string
      episodeId?: string
      titleId?: string
      seed?: string
      rows: number
      cols: number
      map: Record<string, [number, number]>
      capturedAt: number
    }

function emit(payload: RuntimePayload): void {
  try {
    ipcRenderer.sendToHost(HOST_CHANNEL, payload)
  } catch {
  }
}

function emitDebug(message: string, extra?: any): void {
  emit({
    type: 'debug',
    message,
    extra,
    capturedAt: Date.now()
  })
}

function installMessageBridge(): void {
  window.addEventListener('message', (event) => {
    try {
      if (event.source !== window) return

      const data = event.data
      if (!data || typeof data !== 'object') return
      if ((data as any).source !== BRIDGE_SOURCE) return

      const payload = (data as any).payload
      if (!payload || typeof payload !== 'object') return

      emit(payload as RuntimePayload)
    } catch (e: any) {
      emitDebug('message bridge error', String(e?.message || e))
    }
  })
}

function getInjectionContainer(): HTMLElement | null {
  return (
    document.documentElement ||
    document.head ||
    document.body ||
    null
  ) as HTMLElement | null
}

function buildMainWorldCode(): string {
  return `
    ;(() => {
      try {
        if (window.${INJECT_FLAG}) {
          return;
        }
        window.${INJECT_FLAG} = true;
      } catch {}

      const BRIDGE_SOURCE = ${JSON.stringify(BRIDGE_SOURCE)};

      const MSTATE = {
        lastViewerUrl: '',
        lastEpisodeId: '',
        lastTitleId: '',
        lastSeed: '',
        emittedRestoreSignatures: new Set()
      };

      function emit(payload) {
        try {
          window.postMessage({ source: BRIDGE_SOURCE, payload }, '*');
        } catch {}
      }

      function emitDebug(message, extra) {
        emit({
          type: 'debug',
          message,
          extra,
          capturedAt: Date.now()
        });
      }

      function lowerCaseHeaders(input) {
        const out = {};
        try {
          for (const [k, v] of Object.entries(input || {})) {
            const key = String(k || '').trim().toLowerCase();
            if (!key) continue;
            out[key] = String(v ?? '');
          }
        } catch {}
        return out;
      }

      function headersToObject(headersLike) {
        const out = {};
        try {
          if (!headersLike) return out;

          if (typeof Headers !== 'undefined' && headersLike instanceof Headers) {
            headersLike.forEach((value, key) => {
              out[String(key).toLowerCase()] = String(value);
            });
            return out;
          }

          if (Array.isArray(headersLike)) {
            for (const item of headersLike) {
              if (!Array.isArray(item) || item.length < 2) continue;
              out[String(item[0]).toLowerCase()] = String(item[1]);
            }
            return out;
          }

          if (typeof headersLike === 'object') {
            for (const [k, v] of Object.entries(headersLike)) {
              out[String(k).toLowerCase()] = String(v ?? '');
            }
            return out;
          }
        } catch {}
        return out;
      }

      function shouldCapture(url) {
        const s = String(url || '');
        return (
          s.includes('/web/episode/viewer') ||
          s.includes('api.pocket.shonenmagazine.com') ||
          s.includes('se-api.pocket.shonenmagazine.com')
        );
      }

      function extractEpisodeIdFromUrl(url) {
        const m = String(url || '').match(/[?&]episode_id=(\\d+)/i);
        return m ? String(m[1]) : '';
      }

      function tryReadCurrentEpisodeInfoFromLocation() {
        const m = String(location.href || '').match(/\\/title\\/(\\d+)\\/episode\\/(\\d+)/i);
        return {
          titleId: m ? String(m[1]) : '',
          episodeId: m ? String(m[2]) : ''
        };
      }

      function captureRequest(url, method, headers) {
        try {
          if (!shouldCapture(url)) return;

          const reqUrl = String(url || '');
          const epId = extractEpisodeIdFromUrl(reqUrl);
          const info = tryReadCurrentEpisodeInfoFromLocation();

          if (/\\/web\\/episode\\/viewer\\b/i.test(reqUrl)) {
            MSTATE.lastViewerUrl = reqUrl;
            if (epId) MSTATE.lastEpisodeId = epId;
            if (info.titleId) MSTATE.lastTitleId = info.titleId;
          }

          emit({
            type: 'request-headers',
            requestUrl: reqUrl,
            method: String(method || 'GET').toUpperCase(),
            headers: lowerCaseHeaders(headers || {}),
            capturedAt: Date.now()
          });
        } catch (e) {
          emitDebug('captureRequest failed', String(e?.message || e));
        }
      }

      function findScrambleSeed(value, depth = 0) {
        if (!value || typeof value !== 'object') return null;
        if (depth > 8) return null;

        try {
          if ('scramble_seed' in value && value.scramble_seed != null) {
            const seed = String(value.scramble_seed).trim();
            return seed || null;
          }

          for (const key of Object.keys(value)) {
            const found = findScrambleSeed(value[key], depth + 1);
            if (found) return found;
          }
        } catch {}

        return null;
      }

      function installJsonParseHook() {
        const rawJsonParse = JSON.parse.bind(JSON);
        let lastSeed = '';

        JSON.parse = function(text, reviver) {
          const obj = rawJsonParse(text, reviver);

          try {
            const seed = findScrambleSeed(obj);
            if (seed && seed !== lastSeed) {
              lastSeed = seed;
              MSTATE.lastSeed = seed;
              emit({
                type: 'scramble-seed',
                seed,
                href: location.href,
                capturedAt: Date.now()
              });
            }
          } catch (e) {
            emitDebug('json.parse hook error(main-world)', String(e?.message || e));
          }

          return obj;
        };
      }

      function installResponseJsonHook() {
        try {
          if (typeof Response === 'undefined' || !Response.prototype || typeof Response.prototype.json !== 'function') {
            emitDebug('Response.json not available(main-world)');
            return;
          }

          const rawJson = Response.prototype.json;
          let lastSeed = '';

          Response.prototype.json = async function() {
            const data = await rawJson.call(this);

            try {
              const seed = findScrambleSeed(data);
              if (seed && seed !== lastSeed) {
                lastSeed = seed;
                MSTATE.lastSeed = seed;
                emit({
                  type: 'scramble-seed',
                  seed,
                  href: location.href,
                  capturedAt: Date.now()
                });
              }
            } catch (e) {
              emitDebug('response.json hook error(main-world)', String(e?.message || e));
            }

            return data;
          };
        } catch (e) {
          emitDebug('installResponseJsonHook failed(main-world)', String(e?.message || e));
        }
      }

      function installFetchHook() {
        try {
          if (typeof window.fetch !== 'function') {
            emitDebug('window.fetch not available(main-world)');
            return;
          }

          const rawFetch = window.fetch.bind(window);

          window.fetch = async (input, init) => {
            try {
              const req = typeof Request !== 'undefined' && input instanceof Request ? input : null;

              const url =
                typeof input === 'string'
                  ? input
                  : input instanceof URL
                    ? input.toString()
                    : (req && req.url) || '';

              const method = String((init && init.method) || (req && req.method) || 'GET').toUpperCase();

              const mergedHeaders = {
                ...headersToObject(req && req.headers),
                ...headersToObject(init && init.headers)
              };

              captureRequest(url, method, mergedHeaders);
            } catch (e) {
              emitDebug('fetch hook error(main-world)', String(e?.message || e));
            }

            return rawFetch(input, init);
          };
        } catch (e) {
          emitDebug('installFetchHook failed(main-world)', String(e?.message || e));
        }
      }

      function installXhrHook() {
        try {
          const rawOpen = XMLHttpRequest.prototype.open;
          const rawSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;
          const rawSend = XMLHttpRequest.prototype.send;

          XMLHttpRequest.prototype.open = function(method, url, async, username, password) {
            this.__mflow_url = String(url || '');
            this.__mflow_method = String(method || 'GET').toUpperCase();
            this.__mflow_headers = {};
            return rawOpen.call(this, method, url, async ?? true, username, password);
          };

          XMLHttpRequest.prototype.setRequestHeader = function(name, value) {
            try {
              const bag = (this.__mflow_headers ||= {});
              bag[String(name).toLowerCase()] = String(value ?? '');
            } catch {}
            return rawSetRequestHeader.call(this, name, value);
          };

          XMLHttpRequest.prototype.send = function(body) {
            try {
              const url = String(this.__mflow_url || '');
              const method = String(this.__mflow_method || 'GET').toUpperCase();
              const headers = lowerCaseHeaders(this.__mflow_headers || {});
              captureRequest(url, method, headers);
            } catch (e) {
              emitDebug('xhr hook error(main-world)', String(e?.message || e));
            }
            return rawSend.call(this, body);
          };
        } catch (e) {
          emitDebug('installXhrHook failed(main-world)', String(e?.message || e));
        }
      }

      function installCanvasMapHook() {
        function patchDrawImage(proto, tag) {
          if (!proto || typeof proto.drawImage !== 'function') return;

          const rawDrawImage = proto.drawImage;

          proto.drawImage = function(...args) {
            try {
              if (args.length === 9) {
                const [img, sx, sy, sw, sh, dx, dy, dw, dh] = args;

                const srcW = Number(img && img.width || 0);
                const srcH = Number(img && img.height || 0);

                const nSx = Number(sx), nSy = Number(sy), nSw = Number(sw), nSh = Number(sh);
                const nDx = Number(dx), nDy = Number(dy), nDw = Number(dw), nDh = Number(dh);

                const looksLikeTile =
                  srcW > 0 &&
                  srcH > 0 &&
                  nSw > 0 &&
                  nSh > 0 &&
                  nDw > 0 &&
                  nDh > 0 &&
                  Number.isFinite(nSx) &&
                  Number.isFinite(nSy) &&
                  Number.isFinite(nSw) &&
                  Number.isFinite(nSh) &&
                  Number.isFinite(nDx) &&
                  Number.isFinite(nDy) &&
                  Number.isFinite(nDw) &&
                  Number.isFinite(nDh);

                if (looksLikeTile) {
                  const ctx = this;
                  const bucket = (ctx.__mflow_tileBucket ||= {
                    sourceWidth: srcW,
                    sourceHeight: srcH,
                    entries: [],
                    lastAt: 0
                  });

                  const sameShape =
                    bucket.sourceWidth === srcW &&
                    bucket.sourceHeight === srcH;

                  if (!sameShape || Date.now() - bucket.lastAt > 1500) {
                    bucket.sourceWidth = srcW;
                    bucket.sourceHeight = srcH;
                    bucket.entries = [];
                  }

                  bucket.lastAt = Date.now();
                  bucket.entries.push({
                    sx: nSx, sy: nSy, sw: nSw, sh: nSh,
                    dx: nDx, dy: nDy, dw: nDw, dh: nDh
                  });

                  if (bucket.entries.length >= 16) {
                    tryEmitRestoreMap(bucket, tag);
                    bucket.entries = [];
                  }
                }
              }
            } catch (e) {
              emitDebug('drawImage hook error', String(e?.message || e));
            }

            return rawDrawImage.apply(this, args);
          };
        }

        function uniqSorted(nums) {
          return Array.from(new Set(nums.map(v => Number(v)))).sort((a, b) => a - b);
        }

        function approxEq(a, b, eps = 1) {
          return Math.abs(Number(a) - Number(b)) <= eps;
        }

        function findIndexByValue(sortedValues, value, eps = 1) {
          for (let i = 0; i < sortedValues.length; i++) {
            if (approxEq(sortedValues[i], value, eps)) return i;
          }
          return -1;
        }

        function tryEmitRestoreMap(bucket, tag) {
          const entries = Array.isArray(bucket && bucket.entries) ? bucket.entries.slice() : [];
          if (entries.length < 16) return;

          const sxList = uniqSorted(entries.map(x => x.sx));
          const syList = uniqSorted(entries.map(x => x.sy));
          const dxList = uniqSorted(entries.map(x => x.dx));
          const dyList = uniqSorted(entries.map(x => x.dy));

          if (sxList.length !== 4 || syList.length !== 4 || dxList.length !== 4 || dyList.length !== 4) {
            return;
          }

          const map = {};
          let ok = true;

          for (const item of entries.slice(0, 16)) {
            const srcCol = findIndexByValue(sxList, item.sx) + 1;
            const srcRow = findIndexByValue(syList, item.sy) + 1;
            const dstCol = findIndexByValue(dxList, item.dx) + 1;
            const dstRow = findIndexByValue(dyList, item.dy) + 1;

            if (!srcRow || !srcCol || !dstRow || !dstCol) {
              ok = false;
              break;
            }

            map[\`\${srcRow},\${srcCol}\`] = [dstRow, dstCol];
          }

          if (!ok || Object.keys(map).length !== 16) {
            return;
          }

          const info = tryReadCurrentEpisodeInfoFromLocation();
          const episodeId = MSTATE.lastEpisodeId || info.episodeId || '';
          const titleId = MSTATE.lastTitleId || info.titleId || '';
          const seed = MSTATE.lastSeed || '';
          const requestUrl = MSTATE.lastViewerUrl || '';

          const signature = JSON.stringify({
            episodeId,
            titleId,
            seed,
            map
          });

          if (MSTATE.emittedRestoreSignatures.has(signature)) {
            return;
          }
          MSTATE.emittedRestoreSignatures.add(signature);

          emit({
            type: 'restore-map',
            requestUrl,
            episodeId,
            titleId,
            seed,
            rows: 4,
            cols: 4,
            map,
            capturedAt: Date.now()
          });
        }

        try {
          patchDrawImage(
            typeof CanvasRenderingContext2D !== 'undefined' ? CanvasRenderingContext2D.prototype : null,
            'canvas-2d'
          );
        } catch (e) {
          emitDebug('patch canvas 2d failed', String(e?.message || e));
        }

        try {
          patchDrawImage(
            typeof OffscreenCanvasRenderingContext2D !== 'undefined'
              ? OffscreenCanvasRenderingContext2D.prototype
              : null,
            'offscreen-2d'
          );
        } catch (e) {
          emitDebug('patch offscreen canvas failed', String(e?.message || e));
        }
      }

      try {
        installJsonParseHook();
        installResponseJsonHook();
        installFetchHook();
        installXhrHook();
        installCanvasMapHook();
      } catch (e) {
        emitDebug('main-world hook bootstrap error', String(e?.message || e));
      }
    })();
  `
}

function tryInjectMainWorldHookOnce(): boolean {
  try {
    const container = getInjectionContainer()
    if (!container) return false

    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.textContent = buildMainWorldCode()
    container.appendChild(script)
    script.remove()

    return true
  } catch (e: any) {
    emitDebug('tryInjectMainWorldHookOnce failed', String(e?.message || e))
    return false
  }
}

function installMainWorldInjection(): void {
  if (tryInjectMainWorldHookOnce()) return

  let tries = 0
  const maxTries = 200

  const timer = window.setInterval(() => {
    tries += 1

    if (tryInjectMainWorldHookOnce()) {
      window.clearInterval(timer)
      return
    }

    if (tries >= maxTries) {
      window.clearInterval(timer)
      emitDebug('main-world injector timeout')
    }
  }, 10)

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      tryInjectMainWorldHookOnce()
    },
    { once: true }
  )
}

emit({
  type: 'preload-ready',
  href: location.href,
  ua: navigator.userAgent,
  capturedAt: Date.now()
})

installMessageBridge()
installMainWorldInjection()