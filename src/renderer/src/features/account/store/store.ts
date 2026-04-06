import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Session, User, Subscription, AuthChangeEvent } from '@supabase/supabase-js'
import type { AccountProfile, UserRole } from '../models'
import { accountService } from '../services/service'

export const useAccountStore = defineStore('account', () => {
  const session = ref<Session | null>(null)
  const user = ref<User | null>(null)
  const profile = ref<AccountProfile | null>(null)
  const profileLoaded = ref(false)
  const loading = ref(false)

  let authSubscription: Subscription | null = null

  const isLoggedIn = computed(() => !!user.value)

  const role = computed<UserRole | null>(() => {
    if (!profileLoaded.value) return null
    return profile.value?.role ?? 'user'
  })

  const isAdmin = computed(() => role.value === 'admin')

  const clearAuthState = () => {
    session.value = null
    user.value = null
    profile.value = null
    profileLoaded.value = true
  }

  const applySession = (nextSession: Session | null) => {
    session.value = nextSession
    user.value = nextSession?.user ?? null
  }

  const refreshProfile = async () => {
    if (!user.value) {
      profile.value = null
      profileLoaded.value = true
      return
    }

    profileLoaded.value = false
    try {
      profile.value = await accountService.getMyProfile()
    } finally {
      profileLoaded.value = true
    }
  }

  const init = async () => {
    const currentSession = await accountService.getSession()
    applySession(currentSession)

    try {
      await refreshProfile()
    } catch (error) {
      console.error('Init refreshProfile failed:', error)
      profile.value = null
      profileLoaded.value = true
    }
  }

  const handleAuthStateChanged = (event: AuthChangeEvent, nextSession: Session | null) => {
    if (event === 'SIGNED_OUT' || !nextSession?.user) {
      clearAuthState()
      return
    }

    applySession(nextSession)

    window.setTimeout(() => {
      void refreshProfile().catch((error) => {
        console.error('Auth listener refreshProfile failed:', error)
      })
    }, 0)
  }

  const bindAuthListener = () => {
    if (authSubscription) return

    const { data } = accountService.onAuthStateChange((event, nextSession) => {
      handleAuthStateChanged(event, nextSession)
    })

    authSubscription = data.subscription
  }

  const disposeAuthListener = () => {
    authSubscription?.unsubscribe()
    authSubscription = null
  }

  const signUp = async (email: string, password: string) => {
    loading.value = true
    try {
      const data = await accountService.signUp(email, password)
      applySession(data.session ?? null)

      try {
        await refreshProfile()
      } catch (error) {
        console.error('Sign up refreshProfile failed:', error)
        profile.value = null
        profileLoaded.value = true
      }

      return data
    } finally {
      loading.value = false
    }
  }

  const signIn = async (email: string, password: string) => {
    loading.value = true
    try {
      const data = await accountService.signIn(email, password)
      applySession(data.session ?? null)

      try {
        await refreshProfile()
      } catch (error) {
        console.error('Sign in refreshProfile failed:', error)
        profile.value = null
        profileLoaded.value = true
      }

      return data
    } finally {
      loading.value = false
    }
  }

  const signOut = async () => {
    loading.value = true
    try {
      await accountService.signOut()
      clearAuthState()
    } finally {
      loading.value = false
    }
  }

  const changePassword = async (password: string) => {
    loading.value = true
    try {
      await accountService.changePassword(password)
    } finally {
      loading.value = false
    }
  }

  return {
    session,
    user,
    profile,
    profileLoaded,
    loading,
    isLoggedIn,
    role,
    isAdmin,
    init,
    bindAuthListener,
    disposeAuthListener,
    refreshProfile,
    signUp,
    signIn,
    signOut,
    changePassword
  }
})