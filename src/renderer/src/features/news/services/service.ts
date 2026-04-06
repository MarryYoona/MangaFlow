import { supabase } from '../../../shared/supabase/client'
import type { NewsEntry, NewsEntryUpsertInput, NewsSource } from '../models'

const normalizePayload = (payload: NewsEntryUpsertInput) => {
  return {
    title: payload.title.trim(),
    slug: payload.slug.trim(),
    author: payload.author.trim(),
    summary: payload.summary.trim(),
    official_url: payload.official_url.trim(),
    cover_path: payload.cover_path?.trim() || null,
    source_id: payload.source_id,
    status: payload.status,
    weekday: payload.status === 'ongoing' ? payload.weekday : null,
    start_year: payload.status === 'completed' ? payload.start_year : null,
    end_year: payload.status === 'completed' ? payload.end_year : null,
    sort_order: payload.sort_order,
    is_published: payload.is_published
  }
}

const getCurrentUserId = async () => {
  const {
    data: { user }
  } = await supabase.auth.getUser()

  return user?.id ?? null
}

const buildSafeSlug = (input: string) => {
  const value = input
    .trim()
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  return value || 'news'
}

const getFileExtension = (fileName: string) => {
  const parts = fileName.split('.')
  if (parts.length <= 1) return 'jpg'
  return parts[parts.length - 1].toLowerCase()
}

const buildCoverPath = (file: File, slug: string) => {
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const ext = getFileExtension(file.name)
  const safeSlug = buildSafeSlug(slug)
  const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  return `news/${year}/${month}/${safeSlug}-${seed}.${ext}`
}

export const newsService = {
  async getSources(): Promise<NewsSource[]> {
    const { data, error } = await supabase
      .from('news_sources')
      .select('*')
      .eq('is_enabled', true)
      .order('display_order', { ascending: true })

    if (error) throw error
    return (data ?? []) as NewsSource[]
  },

  async getEntries(): Promise<NewsEntry[]> {
    const { data, error } = await supabase
      .from('news_entries')
      .select(`
        id,
        title,
        slug,
        author,
        summary,
        official_url,
        cover_path,
        source_id,
        status,
        weekday,
        start_year,
        end_year,
        sort_order,
        is_published,
        created_at,
        updated_at,
        source:news_sources (
          id,
          key,
          name,
          display_order,
          is_enabled,
          created_at,
          updated_at
        )
      `)
      .order('sort_order', { ascending: true })
      .order('updated_at', { ascending: false })

    if (error) throw error
    return (data ?? []) as unknown as NewsEntry[]
  },

  async createEntry(payload: NewsEntryUpsertInput) {
    const currentUserId = await getCurrentUserId()

    const { error } = await supabase.from('news_entries').insert({
      ...normalizePayload(payload),
      created_by: currentUserId,
      updated_by: currentUserId
    })

    if (error) throw error
  },

  async updateEntry(id: string, payload: NewsEntryUpsertInput) {
    const currentUserId = await getCurrentUserId()

    const { error } = await supabase
      .from('news_entries')
      .update({
        ...normalizePayload(payload),
        updated_by: currentUserId
      })
      .eq('id', id)

    if (error) throw error
  },

  async deleteEntry(id: string) {
    const { error } = await supabase.from('news_entries').delete().eq('id', id)
    if (error) throw error
  },

  async uploadCover(file: File, slug: string): Promise<string> {
    const path = buildCoverPath(file, slug)

    const { error } = await supabase.storage.from('manga-covers').upload(path, file, {
      cacheControl: '3600',
      upsert: false
    })

    if (error) throw error
    return path
  },

  async deleteCover(path: string) {
    if (!path) return

    const { error } = await supabase.storage.from('manga-covers').remove([path])
    if (error) throw error
  },

  getCoverUrl(path: string | null): string {
    if (!path) return ''
    const { data } = supabase.storage.from('manga-covers').getPublicUrl(path)
    return data.publicUrl
  }
}