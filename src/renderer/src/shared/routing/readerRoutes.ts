import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router'
import { RouteName } from './routeNames'

export interface ReaderRouteParams {
  mangaPath: string
  chapterPath: string
  mangaName: string
  chapterName: string
  chapterIndex?: number
  totalChapters?: number
}

const encode = (v: string) => encodeURIComponent(v)
const decode = (v: unknown, fallback = '') => {
  const s = String(v ?? fallback)
  try { return decodeURIComponent(s) } catch { return s }
}

const toNumber = (v: unknown): number | undefined => {
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

export const buildReaderRoute = (params: ReaderRouteParams): RouteLocationRaw => ({
  name: RouteName.Reader,
  query: {
    mangaPath: encode(params.mangaPath),
    chapterPath: encode(params.chapterPath),
    mangaName: encode(params.mangaName),
    chapterName: encode(params.chapterName),
    chapterIndex: params.chapterIndex != null ? String(params.chapterIndex) : undefined,
    totalChapters: params.totalChapters != null ? String(params.totalChapters) : undefined
  }
})

export const parseReaderRoute = (route: RouteLocationNormalizedLoaded): ReaderRouteParams => ({
  mangaPath: decode(route.query.mangaPath, ''),
  chapterPath: decode(route.query.chapterPath, ''),
  mangaName: decode(route.query.mangaName, '漫画'),
  chapterName: decode(route.query.chapterName, ''),
  chapterIndex: toNumber(route.query.chapterIndex),
  totalChapters: toNumber(route.query.totalChapters)
})