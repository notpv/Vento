import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '../lib/supabase'
import { authApi } from '../lib/api'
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
  fetchProfile: () => Promise<void>
  signUp: (email: string, password: string, name?: string, phone?: string, isOrganizer?: boolean) => Promise<{ error?: string }>
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<{ error?: string }>
  signInWithGoogle: () => Promise<{ error?: string }>
  signOut: () => Promise<void>
  updateProfile: (data: Partial<UserProfile['profile_data']>) => Promise<{ error?: string }>
  deleteAccount: () => Promise<{ error?: string }>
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

      fetchProfile: async () => {
        try {
          const { user } = get()
          if (!user) return
          
          // Use API to bypass RLS
          const response = await authApi.getProfile()
          
          if (response.data.user) {
            set({ profile: response.data.user as UserProfile })
          }
        } catch (error) {
          console.error('Error fetching profile:', error)
        }
      },

      initialize: async () => {
        try {
          set({ isLoading: true })
          
          const { data: { session } } = await supabase.auth.getSession()
          
          if (session) {
            // Set basic user info immediately for faster UI
            set({
              user: session.user,
              session,
              isLoading: false,
              isInitialized: true
            })
            
            // Fetch profile in background using API to bypass RLS
            try {
              const response = await authApi.getProfile()
              if (response.data.user) {
                set({ profile: response.data.user as UserProfile })
              }
            } catch (error) {
              console.error('Error fetching profile during init:', error)
            }
          } else {
            // No valid session
            set({ user: null, session: null, profile: null })
          }
          
          // Listen for auth changes
          supabase.auth.onAuthStateChange(async (event, session) => {
            // If signed out event, clear everything
            if (event === 'SIGNED_OUT') {
              set({ user: null, session: null, profile: null })
              return
            }
            
            if (session) {
              set({ user: session.user, session })
              
              // Fetch profile using API
              try {
                const response = await authApi.getProfile()
                if (response.data.user) {
                  set({ profile: response.data.user as UserProfile })
                }
              } catch (error) {
                console.error('Error fetching profile on auth change:', error)
              }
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

      signUp: async (email, password, name, phone, isOrganizer) => {
        try {
          set({ isLoading: true })
          
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { name, phone },
            },
          })
          
          if (error) {
            return { error: error.message }
          }
          
          if (data.user) {
            // Create user profile with phone and role
            await supabase.from('users').upsert({
              id: data.user.id,
              email: data.user.email,
              role: isOrganizer ? 'organizer' : 'attendee',
              profile_data: { name: name || '', phone: phone || '' },
            })
          }
          
          return {}
        } catch (error: any) {
          return { error: error.message }
        } finally {
          set({ isLoading: false })
        }
      },

      signIn: async (email, password, rememberMe = false) => {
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
            set({
              user: data.user,
              session: data.session,
            })
            
            // Set session persistence based on rememberMe
            if (rememberMe) {
              // Session will persist across browser sessions
              await supabase.auth.setSession({
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token,
              })
            }
            
            // Fetch profile using API to bypass RLS
            try {
              const response = await authApi.getProfile()
              if (response.data.user) {
                set({ profile: response.data.user as UserProfile })
              }
            } catch (error) {
              console.error('Error fetching profile after sign in:', error)
            }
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
        // Clear local state first
        set({ user: null, session: null, profile: null })
        // Clear persisted storage
        localStorage.removeItem('vento-auth')
        
        try {
          // Sign out from Supabase with global scope to invalidate all sessions
          await supabase.auth.signOut({ scope: 'global' })
        } catch (error) {
          console.error('Sign out error:', error)
        }
        
        // Force a full page reload to clear any cached state
        window.location.href = '/'
      },

      updateProfile: async (data) => {
        try {
          const { profile } = get()
          if (!profile) return { error: 'No profile found' }
          
          // Use API to bypass RLS
          const response = await authApi.updateProfile(data)
          
          if (response.data.user) {
            set({ profile: response.data.user as UserProfile })
          }
          
          return {}
        } catch (error: any) {
          return { error: error.response?.data?.error || error.message }
        }
      },

      requestOrganizerRole: async () => {
        try {
          const { profile } = get()
          if (!profile) return { error: 'No profile found' }
          
          // Use API to bypass RLS
          const response = await authApi.requestOrganizer()
          
          if (response.data.user) {
            set({ profile: response.data.user as UserProfile })
          }
          
          return {}
        } catch (error: any) {
          return { error: error.response?.data?.error || error.message }
        }
      },

      deleteAccount: async () => {
        try {
          const { user, profile } = get()
          if (!user || !profile) return { error: 'No user found' }
          
          // Delete user data from users table first
          const { error: deleteProfileError } = await supabase
            .from('users')
            .delete()
            .eq('id', user.id)
          
          if (deleteProfileError) {
            return { error: deleteProfileError.message }
          }
          
          // Sign out and clear local state
          try {
            await supabase.auth.signOut()
          } catch (e) {
            // Ignore sign out errors
          }
          
          set({ user: null, session: null, profile: null })
          localStorage.removeItem('vento-auth')
          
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
