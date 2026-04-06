export const RouteName = {
  Account: 'Account',
  News: 'News',
  Forum: 'Forum',
  ForumThread: 'ForumThread',
  Search: 'Search',
  Library: 'Library',
  MangaDetail: 'MangaDetail',
  Reader: 'Reader',
  Settings: 'Settings',
  TranslationWorkbench: 'TranslationWorkbench'
} as const

export type RouteName = typeof RouteName[keyof typeof RouteName]