import { session } from 'electron'

function isLocalAppUrl(url: string): boolean {
  const s = String(url || '').trim().toLowerCase()

  return (
    s.startsWith('file://') ||
    s.startsWith('safe-file://') ||
    s.startsWith('app://') ||
    s.startsWith('http://localhost:') ||
    s.startsWith('http://127.0.0.1:') ||
    s.startsWith('https://localhost:') ||
    s.startsWith('https://127.0.0.1:')
  )
}

export const installCsp = (): void => {
  const isDev = !!(
    process.env.VITE_DEV_SERVER_URL ||
    process.env.ELECTRON_RENDERER_URL ||
    process.env.RENDERER_URL
  )

  const supabaseOrigin = 'https://azbivmyrkrrzofxqmkdh.supabase.co'
  const supabaseWsOrigin = 'wss://azbivmyrkrrzofxqmkdh.supabase.co'

  const cspDev =
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-eval' http://localhost:*; " +
    "style-src 'self' 'unsafe-inline'; " +
    `img-src 'self' data: blob: file: safe-file: http://localhost:* ${supabaseOrigin}; ` +
    `connect-src 'self' ws://localhost:* http://localhost:* ${supabaseOrigin} ${supabaseWsOrigin}; ` +
    "worker-src 'self' blob:;"

  const cspProd =
    "default-src 'self'; " +
    "script-src 'self'; " +
    "style-src 'self' 'unsafe-inline'; " +
    `img-src 'self' data: blob: file: safe-file: ${supabaseOrigin}; ` +
    `connect-src 'self' ${supabaseOrigin} ${supabaseWsOrigin}; ` +
    "worker-src 'self' blob:;"

  const csp = isDev ? cspDev : cspProd

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const url = String(details.url || '')

    if (!isLocalAppUrl(url)) {
      callback({ responseHeaders: details.responseHeaders })
      return
    }

    const responseHeaders = { ...(details.responseHeaders ?? {}) }
    responseHeaders['Content-Security-Policy'] = [csp]
    callback({ responseHeaders })
  })
}