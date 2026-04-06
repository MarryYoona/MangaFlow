export type NewsStatus = 'ongoing' | 'completed'

export type NewsWeekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'
  | 'other'

export interface NewsSource {
  id: number
  key: string
  name: string
  display_order: number
  is_enabled: boolean
  created_at: string
  updated_at: string
}

export interface NewsEntry {
  id: string
  title: string
  slug: string
  author: string
  summary: string
  official_url: string
  cover_path: string | null
  source_id: number
  status: NewsStatus
  weekday: NewsWeekday | null
  start_year: number | null
  end_year: number | null
  sort_order: number
  is_published: boolean
  created_at: string
  updated_at: string
  source: NewsSource | null
}

export interface NewsEntryUpsertInput {
  title: string
  slug: string
  author: string
  summary: string
  official_url: string
  cover_path: string | null
  source_id: number
  status: NewsStatus
  weekday: NewsWeekday | null
  start_year: number | null
  end_year: number | null
  sort_order: number
  is_published: boolean
}