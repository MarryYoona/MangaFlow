import { protocol } from 'electron'
import { createReadStream, promises as fsp } from 'node:fs'
import { Readable } from 'node:stream'
import { guessMimeByPath } from './mime'
import { parseRangeHeader } from './range'

export const registerSafeFileScheme = (): void => {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'safe-file',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
        corsEnabled: true
      }
    }
  ])
}

const fileUrlToPathSafe = (fileUrl: string): string => {
  const u = new URL(fileUrl)
  if (u.protocol !== 'file:') throw new Error('not a file url')

  let pathname = u.pathname || ''
  pathname = decodeURIComponent(pathname)

  if (process.platform === 'win32') {
    if (pathname.startsWith('/') && /^[A-Za-z]:\//.test(pathname.slice(1))) {
      pathname = pathname.slice(1)
    }
    return pathname.replace(/\//g, '\\')
  }

  return pathname
}

export const registerSafeFileProtocolHandler = (): void => {
  protocol.handle('safe-file', async (request) => {
    try {
      const u = new URL(request.url)

      const encodedFileUrl = (u.pathname || '').replace(/^\/+/, '')
      const fileUrl = decodeURIComponent(encodedFileUrl)

      if (!fileUrl.startsWith('file:')) {
        return new Response('Invalid file url', { status: 400 })
      }

      const filePath = fileUrlToPathSafe(fileUrl)

      let st
      try {
        st = await fsp.stat(filePath)
      } catch {
        return new Response('Not found', { status: 404 })
      }

      if (!st.isFile()) return new Response('Not found', { status: 404 })

      const mime = guessMimeByPath(filePath)
      const range = parseRangeHeader(request.headers.get('range'), st.size)

      const commonHeaders: Record<string, string> = {
        'Content-Type': mime,
        'Cache-Control': 'no-store',
        'Accept-Ranges': 'bytes'
      }

      const makeWebStream = (nodeStream: ReturnType<typeof createReadStream>): ReadableStream => {
        request.signal.addEventListener(
          'abort',
          () => {
            nodeStream.destroy()
          },
          { once: true }
        )

        return Readable.toWeb(nodeStream) as unknown as ReadableStream
      }

      if (!range) {
        const nodeStream = createReadStream(filePath)
        return new Response(makeWebStream(nodeStream), {
          status: 200,
          headers: {
            ...commonHeaders,
            'Content-Length': String(st.size)
          }
        })
      }

      const { start, end } = range
      const nodeStream = createReadStream(filePath, { start, end })

      return new Response(makeWebStream(nodeStream), {
        status: 206,
        headers: {
          ...commonHeaders,
          'Content-Length': String(end - start + 1),
          'Content-Range': `bytes ${start}-${end}/${st.size}`
        }
      })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}