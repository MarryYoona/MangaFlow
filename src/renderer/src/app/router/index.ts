import { createRouter, createWebHashHistory } from 'vue-router'
import AppShell from '../../shell/AppShell.vue'
import { RouteName } from '../../shared/routing'

const routes = [
  {
    path: '/translation-workbench',
    name: RouteName.TranslationWorkbench,
    component: () => import('../../features/translation/pages/TranslationWorkbenchPage.vue')
  },
  {
    path: '/',
    component: AppShell,
    redirect: { name: RouteName.Account },
    children: [
      { path: 'account', name: RouteName.Account, component: () => import('../../features/account/pages/AccountPage.vue') },
      { path: 'news', name: RouteName.News, component: () => import('../../features/news/pages/NewsPage.vue') },
      { path: 'forum', name: RouteName.Forum, component: () => import('../../features/forum/pages/ForumPage.vue') },
      { path: 'forum/thread/:threadId', name: RouteName.ForumThread, component: () => import('../../features/forum/pages/ForumThreadPage.vue') },
      { path: 'search', name: RouteName.Search, component: () => import('../../features/search/pages/SearchPage.vue') },
      { path: 'library', name: RouteName.Library, component: () => import('../../features/library/pages/LibraryPage.vue') },
      { path: 'library/manga', name: RouteName.MangaDetail, component: () => import('../../features/library/pages/MangaDetailPage.vue') },
      { path: 'reader', name: RouteName.Reader, component: () => import('../../features/reader/pages/ReaderPage.vue') },
      { path: 'settings', name: RouteName.Settings, component: () => import('../../features/settings/pages/SettingsPage.vue') }
    ]
  }
]

export default createRouter({
  history: createWebHashHistory(),
  routes
})