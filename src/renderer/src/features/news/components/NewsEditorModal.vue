<template>
  <div v-if="show" class="editor-overlay" @click="close">
    <div class="editor-modal" @click.stop>
      <div class="modal-header">
        <div class="modal-header-main">
          <div class="modal-kicker ellipsis-1">NEWS EDITOR</div>
          <h2 class="modal-title ellipsis-1">
            {{ mode === 'create' ? 'Create News' : 'Edit News' }}
          </h2>
        </div>
      </div>

      <div class="modal-body">
        <div class="form-grid">
          <div class="field span-2">
            <label class="field-label ellipsis-1">Title</label>
            <n-input v-model:value="form.title" />
          </div>

          <div class="field span-2">
            <label class="field-label ellipsis-1">Slug</label>
            <n-input v-model:value="form.slug" />
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">Source</label>
            <div class="cycle-select">
              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepSource(-1)"
              >
                ‹
              </n-button>

              <div class="cycle-value ellipsis-1">
                {{ currentSourceLabel }}
              </div>

              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepSource(1)"
              >
                ›
              </n-button>
            </div>
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">Status</label>
            <div class="status-wrap">
              <div class="status-btn-group">
                <n-button
                  secondary
                  :focusable="false"
                  class="status-btn"
                  :class="{ active: form.status === 'ongoing' }"
                  @click="setStatus('ongoing')"
                >
                  Ongoing
                </n-button>

                <n-button
                  secondary
                  :focusable="false"
                  class="status-btn"
                  :class="{ active: form.status === 'completed' }"
                  @click="setStatus('completed')"
                >
                  Completed
                </n-button>
              </div>
            </div>
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">
              {{ form.status === 'ongoing' ? 'Weekday' : 'Start Year' }}
            </label>

            <div v-if="form.status === 'ongoing'" class="cycle-select">
              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepWeekday(-1)"
              >
                ‹
              </n-button>

              <div class="cycle-value ellipsis-1">
                {{ currentWeekdayLabel }}
              </div>

              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepWeekday(1)"
              >
                ›
              </n-button>
            </div>

            <div v-else class="cycle-select">
              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepNumber('start_year', -1, 1900, 2100)"
              >
                ‹
              </n-button>

              <div class="cycle-value cycle-input-wrap">
                <input
                  :value="numericDrafts.start_year"
                  class="cycle-input"
                  inputmode="numeric"
                  placeholder=""
                  @input="handleNumberInput('start_year', $event)"
                  @blur="handleNumberBlur('start_year', 1900, 2100)"
                />
              </div>

              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepNumber('start_year', 1, 1900, 2100)"
              >
                ›
              </n-button>
            </div>
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">End Year</label>
            <div class="cycle-select">
              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepNumber('end_year', -1, 1900, 2100)"
              >
                ‹
              </n-button>

              <div class="cycle-value cycle-input-wrap">
                <input
                  :value="numericDrafts.end_year"
                  class="cycle-input"
                  inputmode="numeric"
                  placeholder=""
                  @input="handleNumberInput('end_year', $event)"
                  @blur="handleNumberBlur('end_year', 1900, 2100)"
                />
              </div>

              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepNumber('end_year', 1, 1900, 2100)"
              >
                ›
              </n-button>
            </div>
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">Author</label>
            <n-input v-model:value="form.author" />
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">Sort Order</label>
            <div class="cycle-select">
              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepNumber('sort_order', -1, 0)"
              >
                ‹
              </n-button>

              <div class="cycle-value cycle-input-wrap">
                <input
                  :value="numericDrafts.sort_order"
                  class="cycle-input"
                  inputmode="numeric"
                  placeholder=""
                  @input="handleNumberInput('sort_order', $event)"
                  @blur="handleNumberBlur('sort_order', 0)"
                />
              </div>

              <n-button
                secondary
                :focusable="false"
                class="cycle-btn"
                @click="stepNumber('sort_order', 1, 0)"
              >
                ›
              </n-button>
            </div>
          </div>

          <div class="field span-2">
            <label class="field-label ellipsis-1">Official URL</label>
            <n-input v-model:value="form.official_url" />
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">Cover Image</label>

            <div class="upload-panel equal-panel">
              <div class="preview-box">
                <img
                  v-if="previewUrl"
                  :src="previewUrl"
                  class="preview-image"
                  alt="cover preview"
                />
                <div v-else class="preview-empty">
                  <div class="preview-empty-kicker ellipsis-1">
                    {{ currentSourceLabel || 'SOURCE' }}
                  </div>
                  <div class="preview-empty-text clamp-2">
                    {{ form.title || 'No image selected' }}
                  </div>
                </div>
              </div>

              <div class="upload-actions">
                <input
                  ref="fileInputRef"
                  class="hidden-file-input"
                  type="file"
                  accept="image/*"
                  @change="handleFileChange"
                />

                <div class="upload-meta">
                  <div class="upload-file-name ellipsis-1">
                    {{ selectedFile?.name || currentCoverText }}
                  </div>
                </div>

                <div class="upload-btn-row">
                  <n-button
                    secondary
                    :focusable="false"
                    @click="triggerFilePick"
                  >
                    Choose Image
                  </n-button>

                  <n-button secondary :focusable="false" @click="clearCover">
                    Remove Cover
                  </n-button>
                </div>
              </div>
            </div>
          </div>

          <div class="field">
            <label class="field-label ellipsis-1">Summary</label>
            <div class="summary-shell equal-panel">
              <textarea
                ref="summaryRef"
                v-model="form.summary"
                class="summary-textarea"
                rows="10"
                @input="handleSummaryInput"
              />
            </div>
          </div>

          <div class="field span-2 switch-row">
            <div class="switch-copy">
              <div class="field-label ellipsis-1 switch-label">Published</div>
            </div>
            <n-switch v-model:value="form.is_published" />
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <n-button
          secondary
          :focusable="false"
          class="footer-btn"
          @click="close"
        >
          Cancel
        </n-button>
        <n-button
          secondary
          :focusable="false"
          :loading="submitting"
          class="footer-btn"
          @click="handleSubmit"
        >
          <span v-if="!submitting">
            {{ mode === 'create' ? 'Create' : 'Save' }}
          </span>
        </n-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import type {
  NewsEntry,
  NewsEntryUpsertInput,
  NewsSource,
  NewsStatus,
  NewsWeekday
} from '../models'
import { useNewsStore } from '../store/store'
import { useContentToast } from '../../../shared/feedback/contentToast'
import { newsService } from '../services/service'

interface Props {
  show: boolean
  mode: 'create' | 'edit'
  entry?: NewsEntry | null
  sources: NewsSource[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  saved: []
}>()

const newsStore = useNewsStore()
const toast = useContentToast()

const submitting = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)
const localPreviewUrl = ref('')
const removeExistingCover = ref(false)

const summaryRef = ref<HTMLTextAreaElement | null>(null)
const lastValidSummary = ref('')

type NumericField = 'start_year' | 'end_year' | 'sort_order'

const form = reactive<{
  title: string
  slug: string
  author: string
  summary: string
  official_url: string
  cover_path: string
  source_id: number | null
  status: NewsStatus
  weekday: NewsWeekday | null
  start_year: number | null
  end_year: number | null
  sort_order: number | null
  is_published: boolean
}>({
  title: '',
  slug: '',
  author: '',
  summary: '',
  official_url: '',
  cover_path: '',
  source_id: null,
  status: 'ongoing',
  weekday: 'monday',
  start_year: null,
  end_year: null,
  sort_order: null,
  is_published: true
})

const numericDrafts = reactive<Record<NumericField, string>>({
  start_year: '',
  end_year: '',
  sort_order: ''
})

const sourceOptions = computed(() =>
  props.sources.map((item) => ({
    label: item.name,
    value: item.id
  }))
)

const weekdayOptions = computed(() => [
  { label: '月曜日', value: 'monday' },
  { label: '火曜日', value: 'tuesday' },
  { label: '水曜日', value: 'wednesday' },
  { label: '木曜日', value: 'thursday' },
  { label: '金曜日', value: 'friday' },
  { label: '土曜日', value: 'saturday' },
  { label: '日曜日', value: 'sunday' },
  { label: 'その他', value: 'other' }
])

const currentSourceLabel = computed(() => {
  const current = sourceOptions.value.find((item) => item.value === form.source_id)
  return current?.label || 'No source'
})

const currentWeekdayLabel = computed(() => {
  const current = weekdayOptions.value.find((item) => item.value === form.weekday)
  return current?.label || 'No weekday'
})

const previewUrl = computed(() => {
  if (localPreviewUrl.value) return localPreviewUrl.value
  if (form.cover_path) return newsService.getCoverUrl(form.cover_path)
  return ''
})

const currentCoverText = computed(() => {
  if (selectedFile.value) return selectedFile.value.name
  if (form.cover_path) return form.cover_path
  return 'No image selected'
})

const revokeLocalPreview = () => {
  if (localPreviewUrl.value) {
    URL.revokeObjectURL(localPreviewUrl.value)
    localPreviewUrl.value = ''
  }
}

const clearSelectedFile = () => {
  selectedFile.value = null
  revokeLocalPreview()

  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const enforceSummaryLimit = () => {
  const el = summaryRef.value
  if (!el) return true

  const style = window.getComputedStyle(el)
  const lineHeight = parseFloat(style.lineHeight)
  const paddingTop = parseFloat(style.paddingTop)
  const paddingBottom = parseFloat(style.paddingBottom)
  const maxHeight = lineHeight * 10 + paddingTop + paddingBottom

  return el.scrollHeight <= maxHeight + 1
}

const handleSummaryInput = async (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  const nextValue = target.value

  form.summary = nextValue
  await nextTick()

  if (!enforceSummaryLimit()) {
    form.summary = lastValidSummary.value
    target.value = lastValidSummary.value
    await nextTick()

    if (summaryRef.value) {
      const pos = summaryRef.value.value.length
      summaryRef.value.setSelectionRange(pos, pos)
    }
    return
  }

  lastValidSummary.value = nextValue
}

const displayNumber = (value: number | null) => {
  return value == null ? '' : String(value)
}

const syncNumericDrafts = () => {
  numericDrafts.start_year = displayNumber(form.start_year)
  numericDrafts.end_year = displayNumber(form.end_year)
  numericDrafts.sort_order = displayNumber(form.sort_order)
}

const parseNumberValue = (raw: string): number | null => {
  const cleaned = raw.replace(/[^\d-]/g, '').trim()

  if (!cleaned || cleaned === '-') return null

  const parsed = Number(cleaned)
  if (!Number.isFinite(parsed)) return null

  return Math.trunc(parsed)
}

const clampNumberValue = (
  value: number | null,
  min?: number,
  max?: number
): number | null => {
  if (value == null) return null

  let next = value

  if (typeof min === 'number' && next < min) next = min
  if (typeof max === 'number' && next > max) next = max

  return next
}

const handleNumberInput = (key: NumericField, event: Event) => {
  const target = event.target as HTMLInputElement
  const cleaned = target.value.replace(/[^\d-]/g, '').trim()

  numericDrafts[key] = cleaned
  form[key] = parseNumberValue(cleaned)
  target.value = cleaned
}

const handleNumberBlur = (key: NumericField, min?: number, max?: number) => {
  const next = clampNumberValue(form[key], min, max)
  form[key] = next
  numericDrafts[key] = displayNumber(next)
}

const stepNumber = (
  key: NumericField,
  direction: -1 | 1,
  min?: number,
  max?: number
) => {
  const current = form[key]
  if (current == null) return

  let next = current + direction

  if (typeof min === 'number' && next < min) next = min
  if (typeof max === 'number' && next > max) next = max

  form[key] = next
  numericDrafts[key] = displayNumber(next)
}

const resetForm = () => {
  form.title = ''
  form.slug = ''
  form.author = ''
  form.summary = ''
  form.official_url = ''
  form.cover_path = ''
  form.source_id = props.sources[0]?.id ?? null
  form.status = 'ongoing'
  form.weekday = 'monday'
  form.start_year = null
  form.end_year = null
  form.sort_order = null
  form.is_published = true
  removeExistingCover.value = false
  lastValidSummary.value = ''
  clearSelectedFile()
  syncNumericDrafts()
}

const fillForm = async (entry: NewsEntry) => {
  form.title = entry.title
  form.slug = entry.slug
  form.author = entry.author
  form.summary = entry.summary || ''
  form.official_url = entry.official_url
  form.cover_path = entry.cover_path ?? ''
  form.source_id = entry.source_id
  form.status = entry.status
  form.weekday = entry.weekday
  form.start_year = entry.start_year
  form.end_year = entry.end_year
  form.sort_order = entry.sort_order ?? null
  form.is_published = entry.is_published
  removeExistingCover.value = false
  clearSelectedFile()
  syncNumericDrafts()

  await nextTick()

  if (!enforceSummaryLimit()) {
    let text = form.summary
    while (text && !enforceSummaryLimit()) {
      text = text.slice(0, -1)
      form.summary = text
      await nextTick()
    }
  }

  lastValidSummary.value = form.summary
}

watch(
  () => props.show,
  async (value) => {
    if (!value) return

    if (props.mode === 'edit' && props.entry) {
      await fillForm(props.entry)
    } else {
      resetForm()
    }
  },
  { immediate: true }
)

watch(
  () => props.sources,
  (nextSources) => {
    if (!form.source_id && nextSources.length > 0) {
      form.source_id = nextSources[0].id
    }
  },
  { immediate: true }
)

watch(
  () => form.status,
  (status) => {
    if (status === 'ongoing') {
      form.start_year = null
      numericDrafts.start_year = ''
      if (!form.weekday) form.weekday = 'monday'
    } else {
      form.weekday = null
    }
  }
)

watch(
  () => props.show,
  (value) => {
    document.body.style.overflow = value ? 'hidden' : ''
  }
)

onBeforeUnmount(() => {
  revokeLocalPreview()
  document.body.style.overflow = ''
})

const close = () => {
  emit('update:show', false)
}

const setStatus = (status: NewsStatus) => {
  form.status = status
}

const stepSource = (direction: -1 | 1) => {
  const options = sourceOptions.value
  if (!options.length) return

  const currentIndex = options.findIndex((item) => item.value === form.source_id)
  const safeIndex = currentIndex >= 0 ? currentIndex : 0
  const nextIndex = (safeIndex + direction + options.length) % options.length
  form.source_id = options[nextIndex].value
}

const stepWeekday = (direction: -1 | 1) => {
  const options = weekdayOptions.value
  if (!options.length) return

  const currentIndex = options.findIndex((item) => item.value === form.weekday)
  const safeIndex = currentIndex >= 0 ? currentIndex : 0
  const nextIndex = (safeIndex + direction + options.length) % options.length
  form.weekday = options[nextIndex].value as NewsWeekday
}

const triggerFilePick = () => {
  fileInputRef.value?.click()
}

const handleFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  if (!file) return

  if (!file.type.startsWith('image/')) {
    toast.warning('Please select an image file')
    input.value = ''
    return
  }

  revokeLocalPreview()
  selectedFile.value = file
  localPreviewUrl.value = URL.createObjectURL(file)
}

const clearCover = () => {
  if (form.cover_path) {
    removeExistingCover.value = true
  }
  form.cover_path = ''
  clearSelectedFile()
}

const handleSubmit = async () => {
  if (submitting.value) return

  handleNumberBlur('start_year', 1900, 2100)
  handleNumberBlur('end_year', 1900, 2100)
  handleNumberBlur('sort_order', 0)

  if (!form.title.trim()) {
    toast.warning('Please enter a title')
    return
  }

  if (!form.slug.trim()) {
    toast.warning('Please enter a slug')
    return
  }

  if (!form.source_id) {
    toast.warning('Please select a source')
    return
  }

  if (!form.official_url.trim()) {
    toast.warning('Please enter the official URL')
    return
  }

  if (!/^https?:\/\//i.test(form.official_url.trim())) {
    toast.warning('The official URL must start with http:// or https://')
    return
  }

  if (form.status === 'ongoing' && !form.weekday) {
    toast.warning('Please select a weekday for ongoing entries')
    return
  }

  if (form.status === 'completed' && !form.start_year) {
    toast.warning('Please enter a start year for completed entries')
    return
  }

  submitting.value = true

  let uploadedPath: string | null = null
  const previousCoverPath =
    props.mode === 'edit' ? props.entry?.cover_path ?? null : null

  try {
    if (selectedFile.value) {
      uploadedPath = await newsService.uploadCover(
        selectedFile.value,
        form.slug || form.title
      )
    }

    const payload: NewsEntryUpsertInput = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      author: form.author.trim(),
      summary: form.summary.trim(),
      official_url: form.official_url.trim(),
      cover_path: uploadedPath ?? (form.cover_path.trim() || null),
      source_id: Number(form.source_id),
      status: form.status,
      weekday: form.status === 'ongoing' ? form.weekday : null,
      start_year: form.status === 'completed' ? form.start_year : null,
      end_year: form.end_year,
      sort_order: form.sort_order ?? 0,
      is_published: form.is_published
    }

    if (props.mode === 'create') {
      await newsStore.createEntry(payload)
      toast.success('News created successfully')
    } else if (props.entry) {
      await newsStore.updateEntry(props.entry.id, payload)
      toast.success('News updated successfully')
    }

    const nextCoverPath = payload.cover_path ?? null
    const shouldDeletePreviousCover =
      !!previousCoverPath &&
      previousCoverPath !== nextCoverPath &&
      (!!uploadedPath || removeExistingCover.value)

    if (shouldDeletePreviousCover) {
      try {
        await newsService.deleteCover(previousCoverPath)
      } catch (error) {
        console.warn('Delete previous cover failed:', error)
      }
    }

    emit('saved')
    close()
  } catch (error: any) {
    if (uploadedPath) {
      try {
        await newsService.deleteCover(uploadedPath)
      } catch (cleanupError) {
        console.warn('Cleanup uploaded cover failed:', cleanupError)
      }
    }

    toast.error(error?.message || 'Save failed')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.editor-overlay {
  position: absolute;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  box-sizing: border-box;
  background: rgba(18, 18, 24, 0.42);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.editor-modal {
  --panel-height: 248px;
  width: min(820px, calc(100% - 40px));
  max-height: calc(100% - 40px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(circle at top right, rgba(99, 226, 183, 0.1), transparent 26%),
    #22222a;
  border: 1px solid #23232a;
  border-radius: 18px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.36);
  color: #ececf0;
}

.modal-header,
.modal-footer {
  min-height: 54px;
  padding: 10px 18px;
  box-sizing: border-box;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
  border-bottom: 1px solid transparent;
  background: #272730;
}

.modal-header-main {
  min-width: 0;
  flex: 1;
}

.modal-kicker {
  color: #63e2b7;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  line-height: 1.1;
}

.modal-title {
  margin: 2px 0 0;
  font-size: 20px;
  line-height: 1.15;
  font-weight: 800;
}

.modal-body {
  padding: 18px;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: thin;
  scrollbar-color: #444450 transparent;
  background: #22222a;
}

.modal-body::-webkit-scrollbar {
  width: 6px;
}

.modal-body::-webkit-scrollbar-track {
  background: transparent;
}

.modal-body::-webkit-scrollbar-thumb {
  background: #444450;
  border-radius: 3px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.field {
  min-width: 0;
}

.field.span-2 {
  grid-column: span 2;
}

.field-label {
  display: block;
  margin-bottom: 6px;
  color: #d8d8de;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
}

.cycle-select {
  min-height: 36px;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) 40px;
  align-items: center;
  gap: 8px;
}

.cycle-btn {
  min-width: 40px;
  padding: 0 !important;
}

.cycle-value {
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 12px;
  border-radius: 12px;
  background: #30303a;
  color: #f0f0f4;
  font-size: 14px;
  text-align: center;
  box-sizing: border-box;
}

.cycle-input-wrap {
  padding: 0 10px;
}

.cycle-input {
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  box-shadow: none;
  background: transparent;
  color: #f0f0f4;
  text-align: center;
  font-size: 14px;
  font-family: inherit;
  appearance: textfield;
  -moz-appearance: textfield;
  caret-color: #63e2b7;
}

.cycle-input::-webkit-outer-spin-button,
.cycle-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.status-wrap {
  min-height: 36px;
  display: flex;
  align-items: center;
}

.status-btn-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.status-btn {
  min-width: 108px;
  height: 32px;
  line-height: 1;
}

.status-btn.active {
  background: rgba(99, 226, 183, 0.16) !important;
  color: #63e2b7 !important;
}

.equal-panel {
  height: var(--panel-height);
}

.upload-panel {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 18px;
  height: var(--panel-height);
  padding: 14px;
  box-sizing: border-box;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
}

.preview-box {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  overflow: hidden;
  background: #0f0f11;
}

.preview-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.preview-empty {
  width: 100%;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-width: 0;
  overflow: hidden;
  background-color: #121214;
  background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
  background-size: 12px 12px;
}

.preview-empty-kicker {
  margin-bottom: 4px;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: #71717a;
  text-transform: uppercase;
}

.preview-empty-text {
  font-size: 14px;
  line-height: 1.4;
  font-weight: 600;
  color: #e4e4e7;
  word-break: break-all;
  white-space: normal;
}

.upload-actions {
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: stretch;
  padding: 4px 0;
}

.upload-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: center;
}

.upload-file-name {
  font-size: 13px;
  color: #ececf0;
  line-height: 1.45;
}

.upload-btn-row {
  flex: 1;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.hidden-file-input {
  display: none;
}

.summary-shell {
  height: var(--panel-height);
  background: #30303a;
  border-radius: 12px;
  overflow: hidden;
  box-sizing: border-box;
}

.summary-textarea {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 14px;
  border: none;
  background: transparent;
  color: #f0f0f4;
  font-size: 14px;
  line-height: 22px;
  outline: none;
  box-shadow: none;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: hidden;
  resize: none;
  font-family: inherit;
  caret-color: #63e2b7;
}

.summary-textarea:focus {
  border: none;
  outline: none;
  box-shadow: none;
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  box-sizing: border-box;
}

.switch-copy {
  min-width: 0;
  flex: 1;
}

.switch-label {
  margin-bottom: 0;
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  border-top: 1px solid transparent;
  background: #272730;
  flex-shrink: 0;
}

.footer-btn {
  min-width: 88px;
}

.ellipsis-1 {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.clamp-2 {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  -webkit-line-clamp: 2;
}

:deep(.n-input),
:deep(.n-base-selection),
:deep(.n-input-number) {
  --n-color: #30303a !important;
  --n-color-focus: #30303a !important;
  --n-color-disabled: #383844 !important;
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-border-pressed: none !important;
  --n-box-shadow-focus: none !important;
  --n-box-shadow-hover: none !important;
  --n-box-shadow-active: none !important;
  --n-border-radius: 12px !important;
  --n-text-color: #f0f0f4 !important;
  --n-placeholder-color: transparent !important;
  --n-caret-color: #63e2b7 !important;
}

:deep(.n-button) {
  --n-color: #3b3b47 !important;
  --n-color-hover: #474755 !important;
  --n-color-focus: #474755 !important;
  --n-color-pressed: #50505f !important;
  --n-color-disabled: #353540 !important;
  --n-text-color: #f0f0f4 !important;
  --n-text-color-hover: #ffffff !important;
  --n-text-color-focus: #ffffff !important;
  --n-text-color-pressed: #ffffff !important;
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-border-pressed: none !important;
  --n-box-shadow-focus: none !important;
  --n-box-shadow-hover: none !important;
  --n-box-shadow-active: none !important;
  --n-border-radius: 12px !important;
  --n-placeholder-color: transparent !important;
  --n-caret-color: #63e2b7 !important;
}

:deep(.n-input),
:deep(.n-input:hover),
:deep(.n-input:focus-within),
:deep(.n-base-selection),
:deep(.n-base-selection:hover),
:deep(.n-base-selection:focus),
:deep(.n-base-selection:focus-within),
:deep(.n-input-number),
:deep(.n-input-number:hover),
:deep(.n-input-number:focus-within) {
  box-shadow: none !important;
  border: none !important;
  outline: none !important;
}

:deep(.n-input .n-input-wrapper),
:deep(.n-input .n-input__border),
:deep(.n-input .n-input__state-border),
:deep(.n-base-selection .n-base-selection__border),
:deep(.n-base-selection .n-base-selection__state-border),
:deep(.n-base-selection-label),
:deep(.n-input-number .n-input-wrapper),
:deep(.n-input-number .n-input__border),
:deep(.n-input-number .n-input__state-border) {
  box-shadow: none !important;
  border: none !important;
  outline: none !important;
}

:deep(.n-button),
:deep(.n-button:hover),
:deep(.n-button:focus),
:deep(.n-button:active) {
  box-shadow: none !important;
  border: none !important;
  outline: none !important;
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-pressed: none !important;
  --n-border-focus: none !important;
  --n-ripple-color: transparent !important;
  --n-height: 32px !important;
  --n-font-size: 13px !important;
  --n-border-radius: 8px !important;
  --n-padding: 0 14px !important;
}

:deep(.status-btn.n-button) {
  --n-height: 32px !important;
  --n-padding: 0 14px !important;
  min-height: 32px !important;
}

:deep(.status-btn.n-button .n-button__content) {
  height: 32px !important;
  min-height: 32px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  line-height: 1 !important;
  transform: translateY(-1.5px);
}

:deep(.n-button) {
  transition: background-color 0.2s ease, color 0.2s ease, opacity 0.2s ease;
}

.cycle-btn:hover,
.footer-btn:hover {
  background: #474755 !important;
  color: #ffffff !important;
}

.status-btn:hover {
  background: #474755 !important;
  color: #ffffff !important;
}

.status-btn.active:hover {
  background: rgba(99, 226, 183, 0.22) !important;
  color: #63e2b7 !important;
}

:deep(.n-button .n-button__content) {
  min-height: 32px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  line-height: 1.1 !important;
}

:deep(.n-button::before),
:deep(.n-button::after) {
  border: none !important;
  box-shadow: none !important;
}

:deep(.n-switch) {
  --n-box-shadow-focus: none !important;
}

@media (max-width: 720px) {
  .editor-overlay {
    padding: 12px;
  }

  .editor-modal {
    width: 100%;
    max-height: 100%;
  }

  .modal-header,
  .modal-body,
  .modal-footer {
    padding-left: 14px;
    padding-right: 14px;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .field.span-2 {
    grid-column: span 1;
  }

  .upload-panel {
    grid-template-columns: 1fr;
  }

  .preview-box {
    min-height: 160px;
  }

  .upload-actions {
    gap: 12px;
  }
}
</style>