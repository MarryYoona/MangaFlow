import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router'
import { RouteName } from './routeNames'

const encode = (v: string) => encodeURIComponent(v)
const decode = (v: unknown, fallback = '') => {
  const s = String(v ?? fallback)
  try { return decodeURIComponent(s) } catch { return s }
}

export const buildMangaDetailRoute = (path: string): RouteLocationRaw => ({
  name: RouteName.MangaDetail,
  query: { path: encode(path) }
})

export const parseMangaDetailRoute = (route: RouteLocationNormalizedLoaded): { path: string } => ({
  path: decode(route.query.path, '')
})