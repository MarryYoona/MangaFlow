import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { supabase } from '../../../shared/supabase/client'
import type { AccountProfile } from '../models'

export const accountService = {
  async getSession() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    return data.session
  },

  async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    })
    if (error) throw error
    return data
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    if (error) throw error
    return data
  },

  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },

  async changePassword(password: string) {
    const { data, error } = await supabase.auth.updateUser({
      password
    })
    if (error) throw error
    return data
  },

  async getMyProfile(): Promise<AccountProfile | null> {
    const { data: authData, error: authError } = await supabase.auth.getUser()
    if (authError) throw authError

    const user = authData.user
    if (!user) return null

    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, role, avatar_path, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle()

    if (error) throw error
    return data as AccountProfile | null
  },

  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void | Promise<void>
  ) {
    return supabase.auth.onAuthStateChange(callback)
  }
}