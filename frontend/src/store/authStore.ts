import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '../lib/supabase'
import type { Session, User } from '@supabase/supabase-js'

export type UserRole = 'admin' | 'organizer' | 'attendee'

export interface UserProfile {
  id: string
  email: string
  role: UserRole
  created_at?: string
  profile_data?: {
    name?: string
    avatar_url?: string
    phone?: string
    bio?: string
  }
}

interface AuthState {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isLoading: boolean
  isInitialized: boolean
  
  initialize: () => Promise<void>
  setUser: (user: User | null) => void
  signUp: (email: string, password: string, name?: string) => Promise<{ error?: string }>
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signInWithGoogle: () => Promise<{ error?: string }>
  signOut: () => Promise<void>
  updateProfile: (data: Partial<UserProfile['profile_data']>) => Promise<{ error?: string }>
  requestOrganizerRole: () => Promise<{ error?: string }>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      profile: null,
      isLoading: false,
      isInitialized: false,

      setUser: (user) => set({ user }),

      initialize: async () => {
        try {
          set({ isLoading: true })
          
          const { data: { session } } = await supabase.auth.getSession()
          
          if (session) {
            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .single()
            
            set({
              user: session.user,
              session,
              profile: profile as UserProfile | null,
            })
          }
          
          // Listen for auth changes
          supabase.auth.onAuthStateChange(async (_event, session) => {
            if (session) {
              const { data: profile } = await supabase
                .from('users')
                .select('*')
                .eq('id', session.user.id)
                .single()
              
              set({
                user: session.user,
                session,
                profile: profile as UserProfile | null,
              })
            } else {
              set({ user: null, session: null, profile: null })
            }
          })
        } catch (error) {
          console.error('Auth initialization error:', error)
        } finally {
          set({ isLoading: false, isInitialized: true })
        }
      },

      signUp: async (email, password, name) => {
        try {
          set({ isLoading: true })
          
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { name },
            },
          })
          
          if (error) {
            return { error: error.message }
          }
          
          if (data.user) {
            // Create user profile
            await supabase.from('users').upsert({
              id: data.user.id,
              email: data.user.email,
              role: 'attendee',
              profile_data: { name: name || '' },
            })
          }
          
          return {}
        } catch (error: any) {
          return { error: error.message }
        } finally {
          set({ isLoading: false })
        }
      },

      signIn: async (email, password) => {
        try {
          set({ isLoading: true })
          
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          })
          
          if (error) {
            return { error: error.message }
          }
          
          if (data.session) {
            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', data.user.id)
              .single()
            
            set({
              user: data.user,
              session: data.session,
              profile: profile as UserProfile | null,
            })
          }
          
          return {}
        } catch (error: any) {
          return { error: error.message }
        } finally {
          set({ isLoading: false })
        }
      },

      signInWithGoogle: async () => {
        try {
          const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo: window.location.origin,
            },
          })
          
          if (error) {
            return { error: error.message }
          }
          
          return {}
        } catch (error: any) {
          return { error: error.message }
        }
      },

      signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, session: null, profile: null })
      },

      updateProfile: async (data) => {
        try {
          const { profile } = get()
          if (!profile) return { error: 'No profile found' }
          
          const { error } = await supabase
            .from('users')
            .update({
              profile_data: { ...profile.profile_data, ...data },
            })
            .eq('id', profile.id)
          
          if (error) {
            return { error: error.message }
          }
          
          set({
            profile: {
              ...profile,
              profile_data: { ...profile.profile_data, ...data },
            },
          })
          
          return {}
        } catch (error: any) {
          return { error: error.message }
        }
      },

      requestOrganizerRole: async () => {
        try {
          const { profile } = get()
          if (!profile) return { error: 'No profile found' }
          
          const { error } = await supabase
            .from('users')
            .update({ role: 'organizer' })
            .eq('id', profile.id)
          
          if (error) {
            return { error: error.message }
          }
          
          set({
            profile: { ...profile, role: 'organizer' },
          })
          
          return {}
        } catch (error: any) {
          return { error: error.message }
        }
      },
    }),
    {
      name: 'vento-auth',
      partialize: (state) => ({
        user: state.user,
        session: state.session,
        profile: state.profile,
      }),
    }
  )
)
