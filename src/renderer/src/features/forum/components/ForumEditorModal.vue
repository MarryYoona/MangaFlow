<template>
  <div v-if="show" class="editor-overlay" @click="close">
    <div class="editor-modal" @click.stop>
      <div class="modal-header">
        <div class="modal-header-main">
          <div class="modal-kicker ellipsis-1">FORUM EDITOR</div>
          <h2 class="modal-title ellipsis-1">Create Thread</h2>
        </div>
      </div>

      <div class="modal-body">
        <div class="form-grid">
          <div class="field span-2">
            <label class="field-label ellipsis-1">Section</label>
            <div class="choice-wrap">
              <div class="choice-group">
                <n-button
                  v-for="section in sections"
                  :key="section.id"
                  secondary
                  :focusable="false"
                  class="choice-btn"
                  :class="{ active: form.sectionKey === section.key }"
                  @click="setSection(section.key)"
                >
                  {{ section.name }}
                </n-button>
              </div>
            </div>
          </div>

          <div class="field span-2">
            <label class="field-label ellipsis-1">Category</label>
            <div class="choice-wrap">
              <div class="choice-group">
                <n-button
                  v-for="category in availableCategories"
                  :key="category.id"
                  secondary
                  :focusable="false"
                  class="choice-btn"
                  :class="{ active: form.categoryKey === category.key }"
                  @click="form.categoryKey = category.key"
                >
                  {{ category.name }}
                </n-button>
              </div>
            </div>
          </div>

          <div class="field span-2">
            <label class="field-label ellipsis-1">Title</label>
            <n-input v-model:value="form.title" />
          </div>

          <div class="field span-2">
            <label class="field-label ellipsis-1">Content</label>
            <div class="content-shell">
              <textarea
                ref="contentTextareaRef"
                v-model="form.content"
                class="content-textarea"
                rows="12"
                @input="handleContentInput"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <n-button secondary :focusable="false" class="footer-btn" @click="close">
          Cancel
        </n-button>

        <n-button
          secondary
          :focusable="false"
          :loading="submitting"
          class="footer-btn"
          @click="handleSubmit"
        >
          <span v-if="!submitting">Create</span>
        </n-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import type { ForumCategory, ForumSection } from '../models'
import { useForumStore } from '../store/store'
import { useContentToast } from '../../../shared/feedback/contentToast'

const props = defineProps<{
  show: boolean
  sections: ForumSection[]
  categories: ForumCategory[]
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  saved: [threadId: string]
}>()

const forumStore = useForumStore()
const toast = useContentToast()

const submitting = computed(() => forumStore.loading)
const contentTextareaRef = ref<HTMLTextAreaElement | null>(null)

const form = reactive({
  sectionKey: '',
  categoryKey: '',
  title: '',
  content: ''
})

const availableCategories = computed(() => {
  if (!form.sectionKey) return []

  const section = props.sections.find((item) => item.key === form.sectionKey)
  if (!section) return []

  return props.categories.filter((item) => item.section_id === section.id && item.is_enabled)
})

const syncContentTextareaHeight = () => {
  const el = contentTextareaRef.value
  if (!el) return

  const baseHeight = 200
  el.style.height = '0px'
  el.style.height = `${Math.max(el.scrollHeight, baseHeight)}px`
}

const handleContentInput = () => {
  syncContentTextareaHeight()
}

const resetForm = async () => {
  const firstSection = props.sections[0]
  form.sectionKey = firstSection?.key ?? ''

  const firstCategory = availableCategories.value[0]
  form.categoryKey = firstCategory?.key ?? ''

  form.title = ''
  form.content = ''

  await nextTick()
  syncContentTextareaHeight()
}

const setSection = (sectionKey: string) => {
  form.sectionKey = sectionKey

  const firstCategory = availableCategories.value[0]
  form.categoryKey = firstCategory?.key ?? ''
}

watch(
  () => props.show,
  async (visible) => {
    if (visible) {
      await resetForm()
    }
  }
)

watch(
  () => props.sections,
  async () => {
    if (props.show) {
      await resetForm()
    }
  },
  { deep: true }
)

const close = () => {
  emit('update:show', false)
}

const handleSubmit = async () => {
  if (!form.sectionKey || !form.categoryKey) {
    toast.warning('请选择分区和子区')
    return
  }

  if (!form.title.trim() || !form.content.trim()) {
    toast.warning('请完整填写标题和内容')
    return
  }

  try {
    const threadId = await forumStore.createThread({
      section_key: form.sectionKey,
      category_key: form.categoryKey,
      title: form.title,
      content: form.content
    })

    toast.success('发帖成功')
    emit('saved', threadId)
    emit('update:show', false)
  } catch (error: any) {
    toast.error(error?.message || '发帖失败')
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
  overflow-y: scroll;
  overflow-x: hidden;
  scrollbar-width: thin;
  scrollbar-color: #444450 #22222a;
  background: #22222a;
}

.modal-body::-webkit-scrollbar {
  width: 4px;
}

.modal-body::-webkit-scrollbar-track {
  background: #22222a;
  border-radius: 2px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: #444450;
  border-radius: 2px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 14px;
  row-gap: 18px;
}

.field {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field.span-2 {
  grid-column: span 2;
}

.field-label {
  display: block;
  margin: 0;
  color: #d8d8de;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
}

.choice-wrap {
  min-height: 32px;
  display: flex;
  align-items: flex-start;
}

.choice-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.choice-btn {
  min-width: 108px;
  height: 32px;
  line-height: 1;
}

.choice-btn.active {
  background: rgba(99, 226, 183, 0.16) !important;
  color: #63e2b7 !important;
}

.content-shell {
  min-height: 248px;
  padding: 14px;
  box-sizing: border-box;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
}

.content-textarea {
  width: 100%;
  min-height: 200px;
  height: auto;
  resize: none;
  overflow: hidden;
  border: none;
  outline: none;
  box-shadow: none;
  background: transparent;
  color: #f0f0f4;
  font-size: 14px;
  line-height: 1.6;
  font-family: inherit;
  caret-color: #63e2b7;
  display: block;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  border-top: 1px solid transparent;
  background: #272730;
}

.footer-btn {
  min-width: 96px;
}

.ellipsis-1 {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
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

:deep(.choice-btn.n-button) {
  --n-height: 32px !important;
  --n-padding: 0 14px !important;
  min-height: 32px !important;
}

:deep(.choice-btn.n-button .n-button__content) {
  height: 100%;
  display: flex !important;
  align-items: center;
  justify-content: center;
  line-height: 1 !important;
  transform: translateY(-1.5px);
}

:deep(.n-button) {
  transition: background-color 0.2s ease, color 0.2s ease, opacity 0.2s ease;
}

.footer-btn:hover {
  opacity: 0.92;
}

:deep(.n-button .n-button__content) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

:deep(.n-button::before),
:deep(.n-button::after) {
  display: none !important;
}
</style>