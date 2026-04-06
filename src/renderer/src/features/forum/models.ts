export interface ForumProfile {
  id: string
  email: string | null
  role: 'admin' | 'user' | string
  avatar_path: string | null
}

export interface ForumSection {
  id: string
  key: string
  name: string
  sort_order: number
  is_enabled: boolean
  created_at: string
  updated_at: string
}

export interface ForumCategory {
  id: string
  section_id: string
  key: string
  name: string
  sort_order: number
  is_enabled: boolean
  created_at: string
  updated_at: string
}

export interface ForumThread {
  id: string
  section_id: string
  category_id: string
  title: string
  author_id: string
  created_at: string
  updated_at: string
  last_post_at: string
  post_count: number
  section: ForumSection | null
  category: ForumCategory | null
  author: ForumProfile | null
}

export interface ForumPost {
  id: string
  thread_id: string
  floor_no: number
  author_id: string
  content: string
  created_at: string
  reply_to_post_id: string | null
  author: ForumProfile | null
}

export interface ForumThreadDetail {
  thread: ForumThread
  posts: ForumPost[]
}

export interface ForumThreadCreateInput {
  section_key: string
  category_key: string
  title: string
  content: string
}