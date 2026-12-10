import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { FiltersProvider } from '../lib/filters'
import { BottomNav } from './BottomNav'
import { Spinner } from './ui'

/** Exige sesión; si no hay, manda a /entrar y recuerda a dónde volver. */
export function RequireAuth() {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="grid min-h-dvh place-items-center"><Spinner /></div>
  if (!user) return <Navigate to={`/entrar?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  return (
    <FiltersProvider>
      <Outlet />
    </FiltersProvider>
  )
}

/** Pantallas con barra inferior. */
export function TabsLayout() {
  return (
    <>
      <main className="mx-auto min-h-dvh max-w-xl pt-[env(safe-area-inset-top)] pb-[calc(6rem+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
      <BottomNav />
    </>
  )
}

/** Pantallas a pantalla completa (formularios, fichas…). */
export function StackLayout() {
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pt-[env(safe-area-inset-top)] pb-[calc(7rem+env(safe-area-inset-bottom))]">
      <Outlet />
    </main>
  )
}

export function AuthLayout() {
  const { user, loading } = useAuth()
  const next = new URLSearchParams(useLocation().search).get('next')
  if (!loading && user) return <Navigate to={next && next.startsWith('/') ? next : '/'} replace />
  return <Outlet />
}
