import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthLayout, RequireAuth, StackLayout, TabsLayout } from './components/Layouts'
import { Spinner } from './components/ui'
import InvitePage from './pages/InvitePage'
import ListPage from './pages/ListPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import SettingsPage from './pages/SettingsPage'
import SharePage from './pages/SharePage'
import WherePage from './pages/WherePage'

// Las pantallas con mapa cargan MapLibre (pesado): se piden solo cuando hacen falta.
const HomePage = lazy(() => import('./pages/HomePage'))
const DetailPage = lazy(() => import('./pages/DetailPage'))
const RestaurantFormPage = lazy(() => import('./pages/RestaurantFormPage'))
const RatePage = lazy(() => import('./pages/RatePage'))
const ImportPage = lazy(() => import('./pages/ImportPage'))

export default function App() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center"><Spinner /></div>}>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/entrar" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
        </Route>
        <Route path="/invitacion/:codigo" element={<InvitePage />} />

        <Route element={<RequireAuth />}>
          <Route element={<TabsLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/lista" element={<ListPage />} />
            <Route path="/donde" element={<WherePage />} />
            <Route path="/compartir" element={<SharePage />} />
          </Route>
          <Route element={<StackLayout />}>
            <Route path="/nuevo" element={<RestaurantFormPage />} />
            <Route path="/r/:id" element={<DetailPage />} />
            <Route path="/r/:id/editar" element={<RestaurantFormPage />} />
            <Route path="/r/:id/valorar" element={<RatePage />} />
            <Route path="/importar" element={<ImportPage />} />
            <Route path="/ajustes" element={<SettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
