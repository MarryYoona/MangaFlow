import { session } from 'electron'

let attached = false
let allowedOrigins: string[] = []

const normalizeOrigin = (value: string): string => value.trim().toLowerCase()

const matchOrigin = (urlValue: string): boolean => {
  try {
    const reqOrigin = new URL(urlValue).origin.toLowerCase()
    return allowedOrigins.includes(reqOrigin)
  } catch {
    return false
  }
}

export const setCorsAllowedOrigins = (origins: string[]): void => {
  allowedOrigins = origins.map(normalizeOrigin).filter(Boolean)
}

export const installCorsHeaderPatch = (): void => {
  if (attached) return
  attached = true

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    if (!matchOrigin(details.url)) {
      callback({ responseHeaders: details.responseHeaders })
      return
    }

    const headers = { ...(details.responseHeaders ?? {}) }
    headers['Access-Control-Allow-Origin'] = ['*']
    headers['Access-Control-Allow-Methods'] = ['GET, POST, PUT, DELETE, OPTIONS']
    headers['Access-Control-Allow-Headers'] = ['*']

    callback({ responseHeaders: headers })
  })
}