export const normalizePath = (path: string, sep = '/') => {
  let s = String(path ?? '').replace(/[\\/]+/g, sep)
  if (s.length > 1 && s.endsWith(sep)) s = s.slice(0, -1)
  return s
}

export const isSubPath = (child: string, parent: string, sep = '/') => {
  const c = normalizePath(child, sep)
  const p = normalizePath(parent, sep)
  return c !== p && c.startsWith(p + sep)
}