<template>
  <div class="thread-page">
    <section class="panel-region header-panel">
      <div class="header-main">
        <button class="back-btn" @click="goBack">
          <n-icon size="16">
            <ArrowBackOutline />
          </n-icon>
        </button>

        <div class="header-copy">
          <div class="thread-kicker">FORUM THREAD</div>
          <div class="thread-title ellipsis-1">
            {{ thread?.title || 'Loading...' }}
          </div>
          <div v-if="thread" class="thread-meta">
            <span>{{ thread.section?.name || '-' }}</span>
            <span>·</span>
            <span>{{ thread.category?.name || '-' }}</span>
            <span>·</span>
            <span>OP {{ getUserLabel(thread.author?.email) }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="panel-region content-panel">
      <div v-if="loading" class="state-block">Loading...</div>
      <div v-else-if="error" class="state-block error-text">{{ error }}</div>
      <div v-else-if="!thread" class="state-block">
        Thread not found or has been deleted
      </div>
      <div v-else-if="!accountStore.isLoggedIn" class="state-block">
        Please sign in to view this thread
      </div>

      <template v-else>
        <div class="thread-body">
          <div ref="composerRef" class="composer-card">
            <div class="composer-title-row">
              <div class="composer-title">Reply</div>
            </div>

            <n-input
              v-model:value="replyContent"
              class="composer-input"
              type="textarea"
              :autosize="{ minRows: 4 }"
            />

            <div class="composer-footer">
              <div class="composer-footer-left">
                <div v-if="replyTargetPostId" class="composer-reply-target">
                  <span class="reply-target-text">
                    Replying to {{ replyTargetFloor }}F ·
                    {{ replyTargetUserLabel }}
                  </span>
                  <button class="clear-reply-btn" @click="clearReplyTarget">
                    Clear
                  </button>
                </div>
              </div>

              <n-button
                class="send-btn"
                :focusable="false"
                :bordered="false"
                :disabled="submittingReply"
                @click="handleReply"
              >
                <span v-if="submittingReply" class="send-spinner" />
                <span v-else class="send-btn-label">Send</span>
              </n-button>
            </div>
          </div>

          <article
            v-for="post in visiblePosts"
            :key="post.id"
            class="floor-card"
            :class="{
              placeholder:
                blockedUserIds.includes(post.author_id) &&
                post.author_id !== accountStore.user?.id
            }"
          >
            <div class="floor-left">
              <div class="avatar-shell">
                <img
                  v-if="getAvatarUrl(post.author?.avatar_path)"
                  :src="getAvatarUrl(post.author?.avatar_path)"
                  alt="avatar"
                  class="avatar-image"
                />
                <div v-else class="avatar-fallback">
                  {{ getAvatarFallback(post.author?.email) }}
                </div>
              </div>
              <div class="author-name ellipsis-1">
                {{ getUserLabel(post.author?.email) }}
              </div>
            </div>

            <div class="floor-right">
              <div class="floor-top">
                <div class="floor-badges">
                  <span class="floor-no">{{ post.floor_no }}F</span>
                  <span
                    v-if="post.author_id === thread.author_id"
                    class="owner-badge"
                  >
                    OP
                  </span>
                </div>
                <div class="floor-time">
                  {{ formatDateTime(post.created_at) }}
                </div>
              </div>

              <div
                v-if="
                  blockedUserIds.includes(post.author_id) &&
                  post.author_id !== accountStore.user?.id
                "
                class="blocked-placeholder"
              >
                This floor is hidden
              </div>

              <template v-else>
                <div v-if="getReplyMeta(post)" class="reply-reference">
                  Reply to {{ getReplyMeta(post)?.floorNo }}F ·
                  {{ getReplyMeta(post)?.userLabel }}
                </div>
                <div class="floor-content">{{ post.content }}</div>
              </template>

              <div class="floor-actions">
                <button class="text-action" @click="focusReply(post)">
                  Reply
                </button>

                <button
                  v-if="post.author_id !== accountStore.user?.id"
                  class="text-action"
                  @click="toggleBlock(post.author_id)"
                >
                  {{
                    blockedUserIds.includes(post.author_id)
                      ? 'Unblock'
                      : 'Block'
                  }}
                </button>

                <button
                  v-if="canDeletePost(post)"
                  class="text-action"
                  :disabled="deletingPostId === post.id"
                  @click="handleDeletePost(post.id)"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowBackOutline } from '@vicons/ionicons5'
import type { ForumPost, ForumThread } from '../models'
import { forumService } from '../services/service'
import { useContentToast } from '../../../shared/feedback/contentToast'
import { useAccountStore } from '../../account/store/store'
import { RouteName } from '../../../shared/routing'

const route = useRoute()
const router = useRouter()
const toast = useContentToast()
const accountStore = useAccountStore()

const loading = ref(false)
const error = ref('')
const thread = ref<ForumThread | null>(null)
const posts = ref<ForumPost[]>([])
const blockedUserIds = ref<string[]>([])
const replyContent = ref('')
const replyTargetPostId = ref<string | null>(null)
const replyTargetFloor = ref<number | null>(null)
const replyTargetUserLabel = ref('')
const submittingReply = ref(false)
const deletingPostId = ref('')
const composerRef = ref<HTMLElement | null>(null)

const threadId = computed(() => String(route.params.threadId || ''))
const visiblePosts = computed(() => posts.value)

const postMap = computed(() => {
  return new Map(posts.value.map((post) => [post.id, post]))
})

const loadThread = async () => {
  if (!threadId.value) {
    error.value = 'Missing thread ID'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const [detail, blockedIds] = await Promise.all([
      forumService.getThreadDetail(threadId.value),
      forumService.getBlockedUserIds()
    ])

    thread.value = detail.thread
    posts.value = detail.posts
    blockedUserIds.value = blockedIds
  } catch (err) {
    console.error('Load thread failed:', err)
    error.value = err instanceof Error ? err.message : 'Failed to load thread'
    thread.value = null
    posts.value = []
  } finally {
    loading.value = false
  }
}

const getUserLabel = (email?: string | null) => {
  if (!email) return 'Unknown'
  return email.split('@')[0]
}

const getAvatarFallback = (email?: string | null) => {
  const label = getUserLabel(email)
  return label.slice(0, 1).toUpperCase()
}

const getAvatarUrl = (path?: string | null) => {
  return forumService.getAvatarUrl(path ?? null)
}

const formatDateTime = (value: string) => {
  if (!value) return '-'
  return new Date(value).toLocaleString('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getReplyMeta = (post: ForumPost) => {
  if (!post.reply_to_post_id) return null

  const target = postMap.value.get(post.reply_to_post_id)

  if (!target) {
    return {
      floorNo: '?',
      userLabel: 'Unknown'
    }
  }

  return {
    floorNo: target.floor_no,
    userLabel: getUserLabel(target.author?.email)
  }
}

const goBack = () => {
  router.push({ name: RouteName.Forum })
}

const focusReply = async (post: ForumPost) => {
  replyTargetPostId.value = post.id
  replyTargetFloor.value = post.floor_no
  replyTargetUserLabel.value = getUserLabel(post.author?.email)

  await nextTick()
  composerRef.value?.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  })
}

const clearReplyTarget = () => {
  replyTargetPostId.value = null
  replyTargetFloor.value = null
  replyTargetUserLabel.value = ''
}

const handleReply = async () => {
  if (!accountStore.isLoggedIn) {
    toast.warning('请先登录后回复')
    return
  }

  if (!replyContent.value.trim() || submittingReply.value || !thread.value) {
    return
  }

  submittingReply.value = true

  try {
    await forumService.createReply(
      thread.value.id,
      replyContent.value,
      replyTargetPostId.value
    )

    replyContent.value = ''
    clearReplyTarget()
    await loadThread()
    await nextTick()

    composerRef.value?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })

    toast.success('回复成功')
  } catch (error: any) {
    toast.error(error?.message || '回复失败')
  } finally {
    submittingReply.value = false
  }
}

const canDeletePost = (post: ForumPost) => {
  if (!accountStore.user) return false
  if (post.floor_no <= 1) return false
  return accountStore.isAdmin || post.author_id === accountStore.user.id
}

const handleDeletePost = async (postId: string) => {
  if (!postId || deletingPostId.value) return

  deletingPostId.value = postId

  try {
    await forumService.deletePost(postId)
    await loadThread()
    toast.success('楼层已删除')
  } catch (error: any) {
    toast.error(error?.message || '删除楼层失败')
  } finally {
    deletingPostId.value = ''
  }
}

const toggleBlock = async (authorId: string) => {
  if (!authorId) return

  const isBlocked = blockedUserIds.value.includes(authorId)

  try {
    if (isBlocked) {
      await forumService.unblockUser(authorId)
      blockedUserIds.value = blockedUserIds.value.filter(
        (id) => id !== authorId
      )
      toast.success('已取消屏蔽')
    } else {
      await forumService.blockUser(authorId)
      blockedUserIds.value = [...blockedUserIds.value, authorId]
      toast.success('已屏蔽该用户')
    }
  } catch (error: any) {
    toast.error(error?.message || (isBlocked ? '取消屏蔽失败' : '屏蔽失败'))
  }
}

watch(
  () => route.params.threadId,
  () => {
    if (!accountStore.isLoggedIn) return
    void loadThread()
  }
)

watch(
  () => accountStore.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) void loadThread()
  },
  { immediate: true }
)
</script>

<style scoped>
.thread-page {
  position: relative;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 16px 24px;
  background-color: #070709;
  color: #e0e0e0;
  box-sizing: border-box;
  font-family: 'Inter', '-apple-system', 'Segoe UI', 'PingFang SC', sans-serif;
  -webkit-font-smoothing: antialiased;
}

.panel-region {
  background-color: #121216;
  border: 1px solid #1e1e24;
  border-radius: 10px;
}

.header-panel {
  flex-shrink: 0;
  padding: 14px 18px;
}

.header-main {
  display: flex;
  align-items: center;
  gap: 14px;
}

.back-btn {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 8px;
  background: #1a1a20;
  color: #d9dbe1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-btn:hover {
  background: #2a2a32;
}

.header-copy {
  min-width: 0;
}

.thread-kicker {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #676b74;
}

.thread-title {
  margin-top: 6px;
  font-size: 22px;
  font-weight: 700;
  color: #f4f4f6;
}

.thread-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
  font-size: 12px;
  color: #8a8d97;
}

.content-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px 4px 16px 16px;
}

.thread-body {
  flex: 1;
  min-height: 0;
  overflow-y: scroll;
  overflow-x: hidden;
  padding-right: 12px;
  scrollbar-width: thin;
  scrollbar-color: #2a2a32 #121216;
  scrollbar-gutter: stable;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.thread-body::-webkit-scrollbar {
  width: 4px;
}

.thread-body::-webkit-scrollbar-thumb {
  background: #2a2a32;
  border-radius: 2px;
}

.thread-body::-webkit-scrollbar-track {
  background: #121216;
  border-radius: 2px;
}

.floor-card {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: 14px;
  padding: 16px;
  border-radius: 10px;
  background: #1a1a20;
}

.floor-card.placeholder {
  background: #17181d;
}

.floor-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.avatar-shell {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  overflow: hidden;
  background: #25262d;
  border: 1px solid #2d2f38;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.avatar-fallback {
  font-size: 24px;
  font-weight: 700;
  color: #c9ccd4;
}

.author-name {
  max-width: 100%;
  font-size: 12px;
  color: #adb1ba;
}

.floor-right {
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.floor-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.floor-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.floor-no {
  font-size: 13px;
  font-weight: 700;
  color: #f4f4f6;
  flex-shrink: 0;
}

.owner-badge {
  height: 20px;
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 11px;
  color: #cdeee3;
  background: rgba(99, 226, 183, 0.12);
  flex-shrink: 0;
}

.floor-time {
  font-size: 12px;
  color: #818590;
  flex-shrink: 0;
}

.reply-reference {
  margin-top: 14px;
  font-size: 12px;
  color: #8fa2c7;
}

.floor-content,
.blocked-placeholder {
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.75;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  color: #e4e6eb;
  max-width: 100%;
}

.blocked-placeholder {
  display: flex;
  align-items: center;
  color: #8b8e97;
  min-height: 72px;
}

.floor-actions {
  margin-top: auto;
  padding-top: 14px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.text-action {
  border: none;
  background: transparent;
  padding: 0;
  color: #9ca0aa;
  font-size: 12px;
  cursor: pointer;
}

.text-action:hover {
  color: #f0f1f4;
}

.text-action:disabled {
  opacity: 0.5;
  cursor: default;
}

.composer-card {
  padding: 16px;
  border-radius: 10px;
  background: #1a1a20;
}

.composer-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.composer-title {
  font-size: 14px;
  font-weight: 700;
  color: #f4f4f6;
}

.composer-footer {
  margin-top: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.composer-footer-left {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}

.composer-reply-target {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: #8fa2c7;
}

.reply-target-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.clear-reply-btn {
  border: none;
  background: transparent;
  color: #8b8e97;
  font-size: 12px;
  cursor: pointer;
  flex-shrink: 0;
}

.clear-reply-btn:hover {
  color: #f0f1f4;
}

.state-block {
  flex: 1;
  min-height: 240px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8a8d97;
  font-size: 14px;
}

.error-text {
  color: #e88080;
}

.ellipsis-1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.n-button),
:deep(.n-button:focus),
:deep(.n-button:hover),
:deep(.n-button:active),
:deep(.n-button:disabled) {
  --n-ripple-color: transparent !important;
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-border-active: none !important;
  --n-border-disabled: none !important;
  --n-box-shadow: none !important;
  --n-box-shadow-hover: none !important;
  --n-box-shadow-focus: none !important;
  --n-box-shadow-active: none !important;
  --n-box-shadow-disabled: none !important;
  --n-state-border-width: 0 !important;
  outline: none !important;
  box-shadow: none !important;
  border: none !important;
}

:deep(.n-button__border),
:deep(.n-button__state-border) {
  display: none !important;
}

:deep(.n-base-wave) {
  display: none !important;
}

:deep(.n-button__content) {
  display: flex !important;
  align-items: center;
  justify-content: center;
  padding: 0 !important;
}

:deep(.send-btn.n-button) {
  height: 32px !important;
  min-width: 72px !important;
  padding: 0 14px !important;
  border-radius: 8px !important;
  background: #23232a !important;
  color: #e6e8ee !important;
}

:deep(.send-btn.n-button:hover) {
  background: #2a2a32 !important;
}

.send-btn-label {
  display: flex;
  align-items: center;
  line-height: 1;
  transform: translateY(-2px);
}

.send-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(230, 232, 238, 0.28);
  border-top-color: #e6e8ee;
  border-radius: 50%;
  animation: send-spin 0.7s linear infinite;
}

@keyframes send-spin {
  to {
    transform: rotate(360deg);
  }
}

:deep(.send-btn .n-button__content) {
  min-width: 100%;
  line-height: 1 !important;
}

:deep(.composer-input.n-input),
:deep(.composer-input .n-input-wrapper),
:deep(.composer-input .n-input__textarea) {
  --n-border: none !important;
  --n-border-hover: none !important;
  --n-border-focus: none !important;
  --n-box-shadow-focus: none !important;
  --n-color: #1f2027 !important;
  --n-color-focus: #23242d !important;
  --n-text-color: #ebedf2 !important;
  --n-placeholder-color: transparent !important;
  border-radius: 8px;
  box-shadow: none !important;
}

:deep(.composer-input .n-input-wrapper) {
  padding: 0 !important;
}

:deep(.composer-input .n-input__textarea) {
  padding: 0 !important;
  display: block !important;
}

:deep(.composer-input textarea),
:deep(.composer-input .n-input__textarea-mirror) {
  width: 100% !important;
  box-sizing: border-box !important;
  padding: 12px 14px !important;
  font-family: inherit !important;
  font-size: 14px !important;
  font-weight: 400 !important;
  line-height: 24px !important;
  letter-spacing: normal !important;
  white-space: pre-wrap !important;
  word-break: normal !important;
  overflow-wrap: break-word !important;
}

:deep(.composer-input textarea) {
  display: block !important;
  min-height: 120px !important;
  overflow-y: hidden !important;
  resize: none !important;
}

:deep(.composer-input .n-input__textarea-mirror) {
  min-height: 0 !important;
}
</style>