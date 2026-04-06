import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { ForumCategory, ForumSection, ForumThread, ForumThreadCreateInput } from '../models'
import { forumService } from '../services/service'

type ForumSectionFilter = string | 'all'
type ForumCategoryFilter = string | 'all'

export const useForumStore = defineStore('forum', () => {
  const sections = ref<ForumSection[]>([])
  const categories = ref<ForumCategory[]>([])
  const threads = ref<ForumThread[]>([])
  const loading = ref(false)
  const error = ref('')
  const searchQuery = ref('')

  const activeSectionKey = ref<ForumSectionFilter>('all')
  const activeCategoryKey = ref<ForumCategoryFilter>('all')

  const visibleSections = computed(() => sections.value.filter((item) => item.is_enabled))

  const activeSection = computed(() => {
    if (activeSectionKey.value === 'all') return null
    return visibleSections.value.find((item) => item.key === activeSectionKey.value) ?? null
  })

  const visibleCategories = computed(() => {
    const list = categories.value.filter((item) => item.is_enabled)
    if (activeSectionKey.value === 'all') return list
    const section = activeSection.value
    if (!section) return []
    return list.filter((item) => item.section_id === section.id)
  })

  const displayedThreads = computed(() => {
    let list = [...threads.value]

    if (activeSectionKey.value !== 'all') {
      list = list.filter((item) => item.section?.key === activeSectionKey.value)
    }

    if (activeCategoryKey.value !== 'all') {
      list = list.filter((item) => item.category?.key === activeCategoryKey.value)
    }

    const q = searchQuery.value.trim().toLowerCase()
    if (q) {
      list = list.filter((item) => {
        const authorEmail = item.author?.email?.toLowerCase() ?? ''
        const title = item.title?.toLowerCase() ?? ''
        const sectionName = item.section?.name?.toLowerCase() ?? ''
        const categoryName = item.category?.name?.toLowerCase() ?? ''
        return (
          title.includes(q) ||
          authorEmail.includes(q) ||
          sectionName.includes(q) ||
          categoryName.includes(q)
        )
      })
    }

    return list.sort((a, b) => b.last_post_at.localeCompare(a.last_post_at))
  })

  const resultCount = computed(() => displayedThreads.value.length)

  const load = async () => {
    loading.value = true
    error.value = ''

    try {
      const [sectionList, categoryList, threadList] = await Promise.all([
        forumService.getSections(),
        forumService.getCategories(),
        forumService.getThreads()
      ])

      sections.value = sectionList
      categories.value = categoryList
      threads.value = threadList

      if (
        activeSectionKey.value !== 'all' &&
        !sectionList.some((item) => item.key === activeSectionKey.value && item.is_enabled)
      ) {
        activeSectionKey.value = 'all'
      }

      if (
        activeCategoryKey.value !== 'all' &&
        !visibleCategories.value.some((item) => item.key === activeCategoryKey.value)
      ) {
        activeCategoryKey.value = 'all'
      }
    } catch (err) {
      console.error('Load forum failed:', err)
      error.value = err instanceof Error ? err.message : '加载论坛失败'
    } finally {
      loading.value = false
    }
  }

  const createThread = async (payload: ForumThreadCreateInput) => {
    const threadId = await forumService.createThread(payload)
    await load()
    return threadId
  }

  const removeThread = async (id: string) => {
    await forumService.deleteThread(id)
    await load()
  }

  const selectSection = (sectionKey: ForumSectionFilter) => {
    activeSectionKey.value = sectionKey
    activeCategoryKey.value = 'all'
  }

  const selectCategory = (categoryKey: ForumCategoryFilter) => {
    activeCategoryKey.value = categoryKey
  }

  return {
    sections,
    categories,
    threads,
    loading,
    error,
    searchQuery,
    activeSectionKey,
    activeCategoryKey,
    visibleSections,
    activeSection,
    visibleCategories,
    displayedThreads,
    resultCount,
    load,
    createThread,
    removeThread,
    selectSection,
    selectCategory
  }
})