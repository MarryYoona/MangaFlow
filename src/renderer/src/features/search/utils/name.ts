export const suggestNameFromTitle = (title: string): string => {
  const nonValidCharRegex = /[\u30FB\u00B7\uFF65]|[^\u4E00-\u9FA5a-zA-Z0-9\u3040-\u309F\u30A0-\u30FF\u31F0-\u31FF\uFF65-\uFF9F\uAC00-\uD7AF\uFF10-\uFF19]/g

  const processedTitle = title
    .trim()
    .replace(nonValidCharRegex, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return processedTitle || `${Date.now()}`
}