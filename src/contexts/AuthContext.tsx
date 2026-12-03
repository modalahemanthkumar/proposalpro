import React, { createContext, useContext, useEffect, useState } from 'react'
import { DEFAULT_PROFILE, DEMO_USER_ID } from '../data/mockSeed'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { proposalService } from '../services/proposalService'
import type { UserProfile } from '../types/proposal'

interface AuthContextValue {
  userId: string | null
  profile: UserProfile | null
  loading: boolean
  isDemoMode: boolean
  isSupabaseReady: boolean
  signIn: (email: string, password: string) => Promise<void>
  signInWithMagicLink: (email: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string, companyName: string) => Promise<string | null>
  signOut: () => Promise<void>
  enterDemoMode: () => void
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const DEMO_SESSION_KEY = 'proposalpro_demo_active_v1'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    let mounted = true

    async function bootstrap() {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase.auth.getSession()
          if (data.session?.user && mounted) {
            const uid = data.session.user.id
            setUserId(uid)
            setIsDemoMode(false)
            const prof = await proposalService.getProfile(uid)
            if (mounted) setProfile(prof)
            setLoading(false)
            return
          }
        } catch {
          // Fall back cleanly if session check fails
        }
      }

      if (localStorage.getItem(DEMO_SESSION_KEY) === 'true' && mounted) {
        setUserId(DEMO_USER_ID)
        setIsDemoMode(true)
        const prof = await proposalService.getProfile(DEMO_USER_ID)
        if (mounted) setProfile(prof)
      }

      if (mounted) setLoading(false)
    }

    bootstrap()

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          localStorage.removeItem(DEMO_SESSION_KEY)
          setUserId(session.user.id)
          setIsDemoMode(false)
          const prof = await proposalService.getProfile(session.user.id)
          setProfile(prof)
        } else if (localStorage.getItem(DEMO_SESSION_KEY) !== 'true') {
          setUserId(null)
          setProfile(null)
        }
      })
      return () => {
        mounted = false
        sub.subscription.unsubscribe()
      }
    }

    return () => {
      mounted = false
    }
  }, [])

  const enterDemoMode = () => {
    localStorage.setItem(DEMO_SESSION_KEY, 'true')
    setUserId(DEMO_USER_ID)
    setIsDemoMode(true)
    proposalService.getProfile(DEMO_USER_ID).then(setProfile).catch(() => setProfile(DEFAULT_PROFILE))
  }

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      enterDemoMode()
      return
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    if (data.user) {
      localStorage.removeItem(DEMO_SESSION_KEY)
      setUserId(data.user.id)
      setIsDemoMode(false)
      const prof = await proposalService.getProfile(data.user.id)
      setProfile(prof)
    }
  }

  const signInWithMagicLink = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      enterDemoMode()
      return
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/app`,
      },
    })
    if (error) throw error
  }

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    companyName: string
  ): Promise<string | null> => {
    if (!isSupabaseConfigured || !supabase) {
      enterDemoMode()
      await proposalService.updateProfile(DEMO_USER_ID, {
        email,
        full_name: fullName,
        company_name: companyName,
      })
      setProfile((prev) =>
        prev ? { ...prev, email, full_name: fullName, company_name: companyName } : prev
      )
      return null
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          company_name: companyName,
        },
      },
    })
    if (error) throw error
    if (!data.session) {
      return 'Check your inbox to confirm your email address, then sign in.'
    }
    return null
  }

  const signOut = async () => {
    localStorage.removeItem(DEMO_SESSION_KEY)
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut()
    }
    setUserId(null)
    setIsDemoMode(false)
    setProfile(null)
  }

  const updateProfile = async (patch: Partial<UserProfile>) => {
    if (!userId) return
    const updated = await proposalService.updateProfile(userId, patch)
    setProfile(updated)
  }

  return (
    <AuthContext.Provider
      value={{
        userId,
        profile,
        loading,
        isDemoMode,
        isSupabaseReady: isSupabaseConfigured,
        signIn,
        signInWithMagicLink,
        signUp,
        signOut,
        enterDemoMode,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
