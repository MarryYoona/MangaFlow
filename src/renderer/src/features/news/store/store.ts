import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  NewsEntry,
  NewsEntryUpsertInput,
  NewsSource,
  NewsStatus,
  NewsWeekday
} from '../models'
import { newsService } from '../services/service'

type NewsWeekdayFilter = NewsWeekday | 'all'
type NewsStatusFilter = NewsStatus | 'all'
type NewsSourceFilter = string | 'all'
type NewsYearGroupFilter = number | '2010s' | '2000s' | '1990s' | '1980s' | 'all'

const weekdayDefs: Array<{ key: NewsWeekday; label: string }> = [
  { key: 'monday', label: '月曜日' },
  { key: 'tuesday', label: '火曜日' },
  { key: 'wednesday', label: '水曜日' },
  { key: 'thursday', label: '木曜日' },
  { key: 'friday', label: '金曜日' },
  { key: 'saturday', label: '土曜日' },
  { key: 'sunday', label: '日曜日' },
  { key: 'other', label: 'その他' }
]

export const useNewsStore = defineStore('news', () => {
  const sources = ref<NewsSource[]>([])
  const entries = ref<NewsEntry[]>([])
  const loading = ref(false)
  const error = ref('')
  const searchQuery = ref('')

  const activeStatus = ref<NewsStatusFilter>('all')
  const activeSourceKey = ref<NewsSourceFilter>('all')
  const activeWeekday = ref<NewsWeekdayFilter>('all')
  const activeYear = ref<NewsYearGroupFilter>('all')

  const visibleSources = computed(() =>
    sources.value.filter((item) => item.is_enabled)
  )

  const activeSource = computed(() => {
    if (activeSourceKey.value === 'all') return null
    return visibleSources.value.find((item) => item.key === activeSourceKey.value) ?? null
  })

  const sourceEntries = computed(() => {
    let list = [...entries.value]

    if (activeSourceKey.value !== 'all') {
      const source = activeSource.value
      if (!source) return []
      list = list.filter((item) => item.source_id === source.id)
    }

    if (activeStatus.value !== 'all') {
      list = list.filter((item) => item.status === activeStatus.value)
    }

    return list
  })

  const weekdayOptions = computed(() => {
    const ongoingEntries = sourceEntries.value.filter((entry) => entry.status === 'ongoing')

    return weekdayDefs.map((item) => ({
      ...item,
      count: ongoingEntries.filter((entry) => entry.weekday === item.key).length
    }))
  })

  const availableYears = computed(() => {
    const years = new Set<number>()

    for (const item of sourceEntries.value) {
      if (item.status === 'completed' && item.start_year != null) {
        years.add(item.start_year)
      }
    }

    return [...years].sort((a, b) => b - a)
  })

  const yearFilterOptions = computed(() => {
    const years = availableYears.value
    const options: Array<{ key: NewsYearGroupFilter; label: string }> = [{ key: 'all', label: '全部' }]

    for (const year of years) {
      if (year >= 2020) {
        options.push({ key: year, label: String(year) })
      }
    }

    const has2010s = years.some((year) => year >= 2010 && year <= 2019)
    const has2000s = years.some((year) => year >= 2000 && year <= 2009)
    const has1990s = years.some((year) => year >= 1990 && year <= 1999)
    const has1980s = years.some((year) => year >= 1980 && year <= 1989)

    if (has2010s) options.push({ key: '2010s', label: '10年代' })
    if (has2000s) options.push({ key: '2000s', label: '00年代' })
    if (has1990s) options.push({ key: '1990s', label: '90年代' })
    if (has1980s) options.push({ key: '1980s', label: '80年代' })

    return options
  })

  const displayedEntries = computed(() => {
    let list = [...sourceEntries.value]

    if (activeStatus.value === 'ongoing' && activeWeekday.value !== 'all') {
      list = list.filter((item) => item.weekday === activeWeekday.value)
    }

    if (activeStatus.value === 'completed' && activeYear.value !== 'all') {
      if (typeof activeYear.value === 'number') {
        list = list.filter((item) => item.start_year === activeYear.value)
      } else {
        list = list.filter((item) => {
          const year = item.start_year
          if (year == null) return false

          if (activeYear.value === '2010s') return year >= 2010 && year <= 2019
          if (activeYear.value === '2000s') return year >= 2000 && year <= 2009
          if (activeYear.value === '1990s') return year >= 1990 && year <= 1999
          if (activeYear.value === '1980s') return year >= 1980 && year <= 1989

          return true
        })
      }
    }

    const q = searchQuery.value.trim().toLowerCase()
    if (q) {
      list = list.filter((item) =>
        item.title?.toLowerCase().includes(q) ||
        item.author?.toLowerCase().includes(q) ||
        item.summary?.toLowerCase().includes(q)
      )
    }

    return list.sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order
      return b.updated_at.localeCompare(a.updated_at)
    })
  })

  const resultCount = computed(() => displayedEntries.value.length)

  const load = async () => {
    loading.value = true
    error.value = ''

    try {
      const [sourceList, entryList] = await Promise.all([
        newsService.getSources(),
        newsService.getEntries()
      ])

      sources.value = sourceList
      entries.value = entryList

      if (
        activeSourceKey.value !== 'all' &&
        !sourceList.some((item) => item.key === activeSourceKey.value && item.is_enabled)
      ) {
        activeSourceKey.value = 'all'
      }

      const validYearKeys = new Set(yearFilterOptions.value.map((item) => item.key))
      if (!validYearKeys.has(activeYear.value)) {
        activeYear.value = 'all'
      }
    } catch (err) {
      console.error('Load news failed:', err)
      error.value = err instanceof Error ? err.message : 'Failed to load news'
    } finally {
      loading.value = false
    }
  }

  const createEntry = async (payload: NewsEntryUpsertInput) => {
    await newsService.createEntry(payload)
    await load()
  }

  const updateEntry = async (id: string, payload: NewsEntryUpsertInput) => {
    await newsService.updateEntry(id, payload)
    await load()
  }

  const removeEntry = async (id: string) => {
    await newsService.deleteEntry(id)
    await load()
  }

  const selectStatus = (status: NewsStatusFilter) => {
    activeStatus.value = status
    activeWeekday.value = 'all'
    activeYear.value = 'all'
  }

  const selectSource = (sourceKey: NewsSourceFilter) => {
    activeSourceKey.value = sourceKey
    activeWeekday.value = 'all'
    activeYear.value = 'all'
  }

  const selectWeekday = (weekday: NewsWeekdayFilter) => {
    activeWeekday.value = weekday
  }

  const selectYear = (year: NewsYearGroupFilter) => {
    activeYear.value = year
  }

  const clearYearFilter = () => {
    activeYear.value = 'all'
  }

  return {
    sources,
    entries,
    loading,
    error,
    searchQuery,
    activeStatus,
    activeSourceKey,
    activeWeekday,
    activeYear,
    visibleSources,
    activeSource,
    weekdayOptions,
    availableYears,
    yearFilterOptions,
    displayedEntries,
    resultCount,
    load,
    createEntry,
    updateEntry,
    removeEntry,
    selectStatus,
    selectSource,
    selectWeekday,
    selectYear,
    clearYearFilter
  }
})