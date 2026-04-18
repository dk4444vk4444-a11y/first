import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

interface AuthContextType {
  user: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string, name: string, role?: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const profileFetchingRef = useRef(false)

  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        // Get session — this uses the stored token
        const { data: { session } } = await supabase.auth.getSession()
        if (mounted && session?.user) {
          await fetchAndSetProfile(session.user.id, mounted)
        }
      } catch (e) {
        console.warn('[Auth] Init error:', e)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('[Auth] State change:', event, session?.user?.email)
      if (!mounted) return

      if (event === 'SIGNED_IN' && session?.user) {
        // Small delay to ensure token is set in supabase client
        setTimeout(async () => {
          if (mounted) {
            await fetchAndSetProfile(session.user.id, mounted)
            setLoading(false)
          }
        }, 100)
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
        setLoading(false)
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        // Re-fetch profile on token refresh if user is set
      } else if (event === 'INITIAL_SESSION') {
        // Handled above in init()
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function fetchAndSetProfile(userId: string, mounted = true) {
    if (profileFetchingRef.current) return
    profileFetchingRef.current = true

    try {
      console.log('[Auth] Fetching profile for:', userId)
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      console.log('[Auth] Profile result:', data, error)

      if (error) {
        console.error('[Auth] Profile fetch error:', error.message, error.code)

        // If profile doesn't exist yet (new user), create one
        if (error.code === 'PGRST116') {
          console.log('[Auth] Profile not found, will be created by trigger')
        }
        // Don't fail — let user through without profile
        if (mounted) {
          setUser({
            id: userId,
            email: '',
            name: 'User',
            role: 'viewer',
            facility_ids: [],
            is_active: true,
            notification_email: true,
            notification_sms: false,
            timezone: 'Asia/Kolkata',
            created_at: new Date().toISOString(),
          })
        }
        return
      }

      if (data && mounted) {
        setUser(data as Profile)
        // Update last_login silently
        supabase.from('profiles')
          .update({ last_login: new Date().toISOString() })
          .eq('id', userId)
          .then(() => {})
      }
    } catch (e) {
      console.warn('[Auth] Profile fetch exception:', e)
    } finally {
      profileFetchingRef.current = false
    }
  }

  async function signIn(email: string, password: string) {
    try {
      setLoading(true)
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setLoading(false)
        return { error: error.message }
      }
      // Loading will be set to false in the onAuthStateChange handler
      return { error: null }
    } catch (e: unknown) {
      setLoading(false)
      return { error: e instanceof Error ? e.message : 'Sign in failed' }
    }
  }

  async function signUp(email: string, password: string, name: string, role = 'viewer') {
    try {
      setLoading(true)
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, role } }
      })
      if (error) {
        setLoading(false)
        return { error: error.message }
      }

      if (data.user) {
        // Create profile
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email,
          name,
          role,
          facility_ids: [],
          is_active: true,
          notification_email: true,
          notification_sms: false,
          timezone: 'Asia/Kolkata',
        }, { onConflict: 'id' })
      }
      return { error: null }
    } catch (e: unknown) {
      setLoading(false)
      return { error: e instanceof Error ? e.message : 'Sign up failed' }
    }
  }

  async function signOut() {
    try {
      setUser(null)
      setLoading(false)
      await supabase.auth.signOut()
    } catch (e) {
      console.warn('[Auth] Sign out error:', e)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
