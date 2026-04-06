import fs from 'fs-extra'
import path from 'node:path'
import vm from 'node:vm'
import sharp from 'sharp'
import type { ScriptMeta } from '../../app/scripts/types'
import { stripImageMetadataByPath } from '../fs/imageStripExif'

export type SearchRuntimeApi = {
  canHandle: (url: string) => Promise<boolean> | boolean
  fetchMangaList: (keyword: string, page: number) => Promise<Array<{ id: string; title: string; cover?: string }>>
  fetchChapters: (mangaId: string) => Promise<Array<{ id: string; title: string }>>
  downloadChapter: (
    mangaId: string,
    chapterId: string,
    targetFolder: string
  ) => Promise<{
    ok: boolean
    saveDir: string
    successCount: number
    failCount: number
    errors: string[]
  }>
}

export type SearchRuntimeMeta = {
  id?: string
  name?: string
  version?: string
  author?: string
  description?: string
  match?: string[]
}

export type SearchRuntimeModule = SearchRuntimeApi & {
  meta?: SearchRuntimeMeta
}

export type HostInjectedApi = Record<string, any>

const wildcardToRegExp = (pattern: string): RegExp => {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${escaped}$`, 'i')
}

export const matchScriptByUrl = (script: ScriptMeta, url: string): boolean => {
  if (!script.match?.length) return false
  return script.match.some((m) => wildcardToRegExp(m).test(url))
}

const ALLOWED_MODULES = new Set([
  'node:fs',
  'node:fs/promises',
  'node:path',
  'node:http',
  'node:https',
  'node:url',
  'node:buffer'
])

const createSafeRequire = () => {
  const nativeRequire = require
  return (id: string) => {
    if (!ALLOWED_MODULES.has(id)) {
      throw new Error(`不允许在脚本中加载模块:${id}`)
    }
    return nativeRequire(id)
  }
}

type GridMapPair = [number, number]
type GridRemapOptions = {
  rect?: { w: number; h: number }
  rows: number
  cols: number
  map: Record<string, GridMapPair>
  output?: {
    format?: 'jpeg' | 'png' | 'webp'
    quality?: number
  }
}

type ImageBlockTransferItem = {
  xsrc: number
  ysrc: number
  width: number
  height: number
  xdest: number
  ydest: number
}

type ImageBlockTransferOptions = {
  width?: number
  height?: number
  background?: {
    r?: number
    g?: number
    b?: number
    alpha?: number
  }
  transfers: ImageBlockTransferItem[]
  output?: {
    format?: 'jpeg' | 'png' | 'webp'
    quality?: number
  }
}

const imageGridRemap = async (input: Buffer, options: GridRemapOptions): Promise<Buffer> => {
  const { data, info } = await sharp(input, { failOn: 'none', animated: false })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const imgW = info.width
  const imgH = info.height
  const channels = info.channels || 4
  if (!imgW || !imgH) return input

  const rows = options.rows
  const cols = options.cols
  if (!rows || !cols || rows <= 0 || cols <= 0) return input

  const rectW = options.rect?.w ?? imgW
  const rectH = options.rect?.h ?? imgH
  if (imgW < rectW || imgH < rectH) return input

  const chunkW = rectW / cols
  const chunkH = rectH / rows
  if (!Number.isInteger(chunkW) || !Number.isInteger(chunkH)) return input

  const out = Buffer.from(data)
  const map = options.map || {}

  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      const [dr, dc] = map[`${r},${c}`] || [r, c]

      const srcX = (c - 1) * chunkW
      const srcY = (r - 1) * chunkH
      const dstX = (dc - 1) * chunkW
      const dstY = (dr - 1) * chunkH

      for (let y = 0; y < chunkH; y++) {
        const sy = srcY + y
        const dy = dstY + y
        if (sy >= imgH || dy >= imgH) continue

        const sBase = (sy * imgW + srcX) * channels
        const dBase = (dy * imgW + dstX) * channels
        data.copy(out, dBase, sBase, sBase + chunkW * channels)
      }
    }
  }

  const fmt = options.output?.format ?? 'jpeg'
  const quality = options.output?.quality ?? 95
  const pipe = sharp(out, { raw: { width: imgW, height: imgH, channels } })

  if (fmt === 'png') return pipe.png().toBuffer()
  if (fmt === 'webp') return pipe.webp({ quality }).toBuffer()
  return pipe.jpeg({ quality, mozjpeg: true }).toBuffer()
}


const imageBlockTransfer = async (
  input: Buffer,
  options: ImageBlockTransferOptions
): Promise<Buffer> => {
  const { data, info } = await sharp(input, { failOn: 'none', animated: false })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const imgW = info.width
  const imgH = info.height
  const channels = info.channels || 4
  if (!imgW || !imgH || channels < 4) return input

  const canvasW = Math.max(1, Math.trunc(Number(options.width || imgW)))
  const canvasH = Math.max(1, Math.trunc(Number(options.height || imgH)))
  const background = {
    r: Math.max(0, Math.min(255, Math.trunc(Number(options.background?.r ?? 255)))),
    g: Math.max(0, Math.min(255, Math.trunc(Number(options.background?.g ?? 255)))),
    b: Math.max(0, Math.min(255, Math.trunc(Number(options.background?.b ?? 255)))),
    alpha: Math.max(0, Math.min(1, Number(options.background?.alpha ?? 1)))
  }

  const out = await sharp({
    create: {
      width: canvasW,
      height: canvasH,
      channels: 4,
      background
    }
  })
    .raw()
    .toBuffer()

  const transfers = Array.isArray(options.transfers) ? options.transfers : []

  for (const item of transfers) {
    const xsrc = Math.trunc(Number(item?.xsrc || 0))
    const ysrc = Math.trunc(Number(item?.ysrc || 0))
    const width = Math.trunc(Number(item?.width || 0))
    const height = Math.trunc(Number(item?.height || 0))
    const xdest = Math.trunc(Number(item?.xdest || 0))
    const ydest = Math.trunc(Number(item?.ydest || 0))

    if (width <= 0 || height <= 0) continue

    if (
      xsrc < 0 ||
      ysrc < 0 ||
      xdest < 0 ||
      ydest < 0 ||
      xsrc + width > imgW ||
      ysrc + height > imgH ||
      xdest + width > canvasW ||
      ydest + height > canvasH
    ) {
      throw new Error(
        `imageBlockTransfer越界:src(${xsrc},${ysrc},${width},${height})dst(${xdest},${ydest})img(${imgW}x${imgH})canvas(${canvasW}x${canvasH})`
      )
    }

    for (let y = 0; y < height; y++) {
      const sBase = ((ysrc + y) * imgW + xsrc) * 4
      const dBase = ((ydest + y) * canvasW + xdest) * 4
      data.copy(out, dBase, sBase, sBase + width * 4)
    }
  }

  const fmt = options.output?.format ?? 'jpeg'
  const quality = options.output?.quality ?? 95
  const pipe = sharp(out, {
    raw: { width: canvasW, height: canvasH, channels: 4 }
  })

  if (fmt === 'png') return pipe.png().toBuffer()
  if (fmt === 'webp') return pipe.webp({ quality }).toBuffer()
  return pipe.jpeg({ quality, mozjpeg: true }).toBuffer()
}

export const loadSearchRuntimeFromFile = async (
  filePath: string,
  injectedApi: HostInjectedApi = {}
): Promise<SearchRuntimeModule> => {
  const code = await fs.readFile(filePath, 'utf-8')
  const moduleObj = { exports: {} as any }


  const baseSandbox = {
    module: moduleObj,
    exports: moduleObj.exports,
    require: createSafeRequire(),
    console,
    setTimeout,
    clearTimeout,
    Buffer,
    fetch: globalThis.fetch,
    URL: globalThis.URL,
    TextEncoder: globalThis.TextEncoder,
    TextDecoder: globalThis.TextDecoder,

    __mflow_joinPath: (...parts: string[]) => path.join(...parts),

    __mflow_ensureDir: async (dir: string) => {
      await fs.ensureDir(dir)
      return true
    },

    __mflow_saveBinary: async (
      targetPath: string,
      data: ArrayBuffer | Uint8Array | Buffer,
      ensureDir = true
    ) => {
      if (!targetPath) throw new Error('targetPath为空')
      if (ensureDir) await fs.ensureDir(path.dirname(targetPath))

      let buf: Buffer
      if (Buffer.isBuffer(data)) buf = data
      else if (data instanceof Uint8Array) buf = Buffer.from(data)
      else buf = Buffer.from(data)

      buf = await stripImageMetadataByPath(targetPath, buf)
      await fs.writeFile(targetPath, buf)
      return true
    },

    __mflow_imageGridRemap: async (data: ArrayBuffer | Uint8Array | Buffer, options: GridRemapOptions) => {
      let buf: Buffer
      if (Buffer.isBuffer(data)) buf = data
      else if (data instanceof Uint8Array) buf = Buffer.from(data)
      else buf = Buffer.from(data)
      return await imageGridRemap(buf, options)
    },

    __mflow_imageBlockTransfer: async (
      data: ArrayBuffer | Uint8Array | Buffer,
      options: ImageBlockTransferOptions
    ) => {
      let buf: Buffer
      if (Buffer.isBuffer(data)) buf = data
      else if (data instanceof Uint8Array) buf = Buffer.from(data)
      else buf = Buffer.from(data)
      return await imageBlockTransfer(buf, options)
    },
  }

  const sandbox = {
    ...baseSandbox,
    ...injectedApi
  }

  const context = vm.createContext(sandbox)
  const wrapped = `(function(){${code}\n;return module.exports;})()`
  const exported = vm.runInContext(wrapped, context, { timeout: 30000, filename: filePath })

  if (!exported || typeof exported !== 'object') {
    throw new Error('脚本未导出对象')
  }

  for (const k of ['canHandle', 'fetchMangaList', 'fetchChapters', 'downloadChapter'] as const) {
    if (typeof (exported as any)[k] !== 'function') {
      throw new Error(`脚本缺少函数:${k}`)
    }
  }

  return exported as SearchRuntimeModule
}