import { supabase } from '../../../shared/supabase/client'
import type {
  ForumCategory,
  ForumPost,
  ForumSection,
  ForumThread,
  ForumThreadCreateInput,
  ForumThreadDetail
} from '../models'

const getCurrentUserId = async () => {
  const {
    data: { user }
  } = await supabase.auth.getUser()

  return user?.id ?? null
}

export const forumService = {
  async getSections(): Promise<ForumSection[]> {
    const { data, error } = await supabase
      .from('forum_sections')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })

    if (error) throw error
    return (data ?? []) as ForumSection[]
  },

  async getCategories(): Promise<ForumCategory[]> {
    const { data, error } = await supabase
      .from('forum_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })

    if (error) throw error
    return (data ?? []) as ForumCategory[]
  },

  async getThreads(): Promise<ForumThread[]> {
    const { data, error } = await supabase
      .from('forum_threads')
      .select(`
        id,
        section_id,
        category_id,
        title,
        author_id,
        created_at,
        updated_at,
        last_post_at,
        post_count,
        section:forum_sections!forum_threads_section_id_fkey (
          id,
          key,
          name,
          sort_order,
          is_enabled,
          created_at,
          updated_at
        ),
        category:forum_categories!forum_threads_category_id_fkey (
          id,
          section_id,
          key,
          name,
          sort_order,
          is_enabled,
          created_at,
          updated_at
        ),
        author:profiles!forum_threads_author_id_fkey (
          id,
          email,
          role,
          avatar_path
        )
      `)
      .order('last_post_at', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data ?? []) as unknown as ForumThread[]
  },

  async getThreadDetail(threadId: string): Promise<ForumThreadDetail> {
    const [{ data: threadData, error: threadError }, { data: postData, error: postError }] =
      await Promise.all([
        supabase
          .from('forum_threads')
          .select(`
            id,
            section_id,
            category_id,
            title,
            author_id,
            created_at,
            updated_at,
            last_post_at,
            post_count,
            section:forum_sections!forum_threads_section_id_fkey (
              id,
              key,
              name,
              sort_order,
              is_enabled,
              created_at,
              updated_at
            ),
            category:forum_categories!forum_threads_category_id_fkey (
              id,
              section_id,
              key,
              name,
              sort_order,
              is_enabled,
              created_at,
              updated_at
            ),
            author:profiles!forum_threads_author_id_fkey (
              id,
              email,
              role,
              avatar_path
            )
          `)
          .eq('id', threadId)
          .single(),
        supabase
          .from('forum_posts')
          .select(`
            id,
            thread_id,
            floor_no,
            author_id,
            content,
            created_at,
            reply_to_post_id,
            author:profiles!forum_posts_author_id_fkey (
              id,
              email,
              role,
              avatar_path
            )
          `)
          .eq('thread_id', threadId)
          .order('floor_no', { ascending: true })
      ])

    if (threadError) throw threadError
    if (postError) throw postError

    return {
      thread: threadData as unknown as ForumThread,
      posts: (postData ?? []) as unknown as ForumPost[]
    }
  },

  async getBlockedUserIds(): Promise<string[]> {
    const userId = await getCurrentUserId()
    if (!userId) return []

    const { data, error } = await supabase
      .from('forum_user_blocks')
      .select('blocked_user_id')
      .eq('user_id', userId)

    if (error) throw error
    return (data ?? []).map((item) => item.blocked_user_id as string)
  },

  async createThread(payload: ForumThreadCreateInput): Promise<string> {
    const { data, error } = await supabase.rpc('create_forum_thread', {
      p_section_key: payload.section_key,
      p_category_key: payload.category_key,
      p_title: payload.title,
      p_content: payload.content
    })

    if (error) throw error
    return data as string
  },

  async createReply(threadId: string, content: string, replyToPostId: string | null = null): Promise<string> {
    const { data, error } = await supabase.rpc('create_forum_reply', {
      p_thread_id: threadId,
      p_content: content,
      p_reply_to_post_id: replyToPostId
    })

    if (error) throw error
    return data as string
  },

  async deleteThread(threadId: string) {
    const { error } = await supabase.from('forum_threads').delete().eq('id', threadId)
    if (error) throw error
  },

  async deletePost(postId: string) {
    const { error } = await supabase.from('forum_posts').delete().eq('id', postId)
    if (error) throw error
  },

  async blockUser(blockedUserId: string) {
    const userId = await getCurrentUserId()
    if (!userId) throw new Error('请先登录')

    const { error } = await supabase.from('forum_user_blocks').upsert(
      {
        user_id: userId,
        blocked_user_id: blockedUserId
      },
      {
        onConflict: 'user_id,blocked_user_id',
        ignoreDuplicates: true
      }
    )

    if (error) throw error
  },

  async unblockUser(blockedUserId: string) {
    const userId = await getCurrentUserId()
    if (!userId) throw new Error('请先登录')

    const { error } = await supabase
      .from('forum_user_blocks')
      .delete()
      .eq('user_id', userId)
      .eq('blocked_user_id', blockedUserId)

    if (error) throw error
  },

  getAvatarUrl(path: string | null): string {
    if (!path) return ''
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    return data.publicUrl
  }
}