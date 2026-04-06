import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { FileEntry } from '../models'
import { fileService } from '../../../shared/services/service'
import { filterSearchResults } from '../domain/searchFilter'

type Clipboard = { type: 'copy' | 'cut'; paths: string[] } | null
type HistoryEntry = { type: 'path'; value: string } | { type: 'search'; token: string }
type SearchSnapshot = { query: string; results: FileEntry[]; basePath: string }

const createSearchToken = () =>
  `search-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export const useLibraryExplorerStore = defineStore('libraryExplorer', () => {
  const currentPath = ref('')
  const libraryRootPath = ref('')
  const fileList = ref<FileEntry[]>([])
  const selectedPaths = ref<Set<string>>(new Set())
  const history = ref<HistoryEntry[]>([])
  const historyIndex = ref(-1)
  const viewMode = ref<'grid' | 'list'>('grid')
  const sortOrder = ref<'asc' | 'desc'>('asc')
  const loading = ref(false)
  const searchQuery = ref('')
  const isSearching = ref(false)

  const clipboard = ref<Clipboard>(null)
  const renamingPath = ref('')
  const renameTempName = ref('')

  const currentSearchToken = ref<string | null>(null)
  const searchSnapshots = new Map<string, SearchSnapshot>()

  const pushHistory = (entry: HistoryEntry) => {
    if (historyIndex.value < history.value.length - 1) {
      history.value = history.value.slice(0, historyIndex.value + 1)
    }
    history.value.push(entry)
    historyIndex.value = history.value.length - 1
  }

  const resolveConfiguredRoot = async (): Promise<string> => {
    const settings = await window.settingsAPI.getAppSettings()
    let root = settings.libraryPath?.trim() || ''

    if (root && !(await fileService.pathExists(root))) {
      root = ''
    }
    if (!root) {
      root = await fileService.getDefaultPath()
    }

    return root
  }

  const init = async () => {
    if (!currentPath.value) {
      const root = await resolveConfiguredRoot()
      libraryRootPath.value = root
      await navigateTo(root)
    } else if (!libraryRootPath.value) {
      libraryRootPath.value = currentPath.value
    }
  }

  const reloadFromSettings = async () => {
    const root = await resolveConfiguredRoot()
    libraryRootPath.value = root

    searchQuery.value = ''
    isSearching.value = false
    currentSearchToken.value = null
    searchSnapshots.clear()
    history.value = []
    historyIndex.value = -1

    await navigateTo(root)
  }

  const navigateTo = async (path: string, isHistoryNav = false) => {
    if (!path) return
    if (!isHistoryNav && path !== currentPath.value) {
      pushHistory({ type: 'path', value: path })
    }

    loading.value = true
    try {
      if (!(await fileService.pathExists(path))) return
      const files = await fileService.readDir(path)
      fileList.value = Array.isArray(files) ? files : []
      currentPath.value = path
      selectedPaths.value.clear()
      searchQuery.value = ''
      isSearching.value = false
      currentSearchToken.value = null
      renamingPath.value = ''
    } finally {
      loading.value = false
    }
  }

  const performSearch = async () => {
    const q = searchQuery.value.trim()
    if (!q) {
      isSearching.value = false
      currentSearchToken.value = null
      await refresh()
      return
    }

    loading.value = true
    isSearching.value = true
    try {
      const searchBase = libraryRootPath.value || currentPath.value
      currentPath.value = searchBase

      const raw = await fileService.deepSearch(searchBase, q)
      const list = Array.isArray(raw) ? (raw as FileEntry[]) : []
      const sep = fileService.separator()
      const filtered = filterSearchResults(list, sep)

      if (!currentSearchToken.value) {
        currentSearchToken.value = createSearchToken()
        pushHistory({ type: 'search', token: currentSearchToken.value })
      }

      searchSnapshots.set(currentSearchToken.value, {
        query: q,
        results: filtered,
        basePath: searchBase
      })

      fileList.value = filtered
      selectedPaths.value.clear()
      renamingPath.value = ''
    } finally {
      loading.value = false
    }
  }

  const applyHistoryEntry = async (entry: HistoryEntry) => {
    if (entry.type === 'search') {
      const snap = searchSnapshots.get(entry.token)
      if (!snap) return
      loading.value = true
      try {
        isSearching.value = true
        currentSearchToken.value = entry.token
        searchQuery.value = snap.query
        currentPath.value = snap.basePath
        fileList.value = snap.results
        selectedPaths.value.clear()
        renamingPath.value = ''
      } finally {
        loading.value = false
      }
      return
    }

    await navigateTo(entry.value, true)
  }

  const goBack = () => {
    if (historyIndex.value > 0) {
      historyIndex.value -= 1
      applyHistoryEntry(history.value[historyIndex.value])
    }
  }

  const goForward = () => {
    if (historyIndex.value < history.value.length - 1) {
      historyIndex.value += 1
      applyHistoryEntry(history.value[historyIndex.value])
    }
  }

  const refresh = async () => {
    if (isSearching.value && currentSearchToken.value) {
      const snap = searchSnapshots.get(currentSearchToken.value)
      if (snap) {
        fileList.value = snap.results
        selectedPaths.value.clear()
        return
      }
    }
    await navigateTo(currentPath.value, true)
  }

  const sortedFiles = computed(() => {
    return [...fileList.value].sort((a, b) => {
      let result = 0
      if (a.isDirectory === b.isDirectory) {
        result = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
      } else {
        result = a.isDirectory ? -1 : 1
      }
      return sortOrder.value === 'asc' ? result : -result
    })
  })

  const createNewFolder = async () => {
    const newPath = await fileService.createFolder(currentPath.value)
    await refresh()
    initRename(newPath, fileService.separator())
  }

  const initRename = (fullPath: string, sep: string) => {
    renamingPath.value = fullPath
    renameTempName.value = fullPath.split(sep).pop() || ''
    selectedPaths.value.clear()
    selectedPaths.value.add(fullPath)
  }

  const commitRename = async () => {
    if (!renamingPath.value || !renameTempName.value.trim()) {
      renamingPath.value = ''
      return
    }
    await fileService.rename(renamingPath.value, renameTempName.value.trim())
    renamingPath.value = ''
    await refresh()
  }

  const cancelRename = () => {
    renamingPath.value = ''
  }

  const deleteSelection = async () => {
    if (selectedPaths.value.size === 0) return
    await fileService.deleteItems(Array.from(selectedPaths.value))
    selectedPaths.value.clear()
    await refresh()
  }

  const cut = () => {
    if (selectedPaths.value.size === 0) return
    clipboard.value = { type: 'cut', paths: Array.from(selectedPaths.value) }
  }

  const copy = () => {
    if (selectedPaths.value.size === 0) return
    clipboard.value = { type: 'copy', paths: Array.from(selectedPaths.value) }
  }

  const paste = async () => {
    if (!clipboard.value || !clipboard.value.paths.length) return
    loading.value = true
    try {
      const op: 'copy' | 'cut' = clipboard.value.type === 'cut' ? 'cut' : 'copy'
      const src = [...clipboard.value.paths]
      const dest = String(currentPath.value)

      const ok = await fileService.pasteItems(op, src, dest)
      if (ok && op === 'cut') clipboard.value = null
    } finally {
      await refresh()
      loading.value = false
    }
  }

  const toggleSelection = (path: string, multi: boolean) => {
    if (!multi) {
      selectedPaths.value.clear()
      selectedPaths.value.add(path)
    } else {
      if (selectedPaths.value.has(path)) selectedPaths.value.delete(path)
      else selectedPaths.value.add(path)
    }
  }

  const restoreFromDetail = async () => {
    if (!currentPath.value) {
      await init()
      return
    }
    selectedPaths.value.clear()
    renamingPath.value = ''
    if (!isSearching.value) {
      await refresh()
    }
  }

  return {
    currentPath,
    libraryRootPath,
    sortedFiles,
    selectedPaths,
    viewMode,
    sortOrder,
    loading,
    searchQuery,
    clipboard,
    renamingPath,
    renameTempName,
    isSearching,
    init,
    reloadFromSettings,
    navigateTo,
    goBack,
    goForward,
    refresh,
    createNewFolder,
    initRename,
    commitRename,
    cancelRename,
    deleteSelection,
    toggleSelection,
    cut,
    copy,
    paste,
    performSearch,
    restoreFromDetail,
    canGoBack: computed(() => historyIndex.value > 0),
    canGoForward: computed(() => historyIndex.value < history.value.length - 1)
  }
})