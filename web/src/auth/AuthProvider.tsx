import type { Session, User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'

type AuthState = { session: Session | null; user: User | null; loading: boolean }

const AuthContext = createContext<AuthState>({ session: null, user: null, loading: true })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  return <AuthContext value={{ session, user: session?.user ?? null, loading }}>{children}</AuthContext>
}

export const useAuth = () => useContext(AuthContext)

export function useUserId(): string {
  const { user } = useAuth()
  if (!user) throw new Error('useUserId solo se usa dentro de rutas protegidas')
  return user.id
}
