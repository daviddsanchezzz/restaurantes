import { ChevronRight, Download, LogOut } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Avatar, BackButton, Button, ErrorNote, Field, InfoNote, PageHeader, SectionLabel, personColor } from '../components/ui'
import { deleteAccount, errMsg, restaurantsToCsv, updateDisplayName } from '../data/api'
import { useAppMutation, useProfileMap, useRestaurants } from '../data/hooks'
import { supabase } from '../lib/supabase'

const Group = ({ children }: { children: ReactNode }) => <div className="overflow-hidden rounded-2xl border border-line bg-white">{children}</div>

export default function SettingsPage() {
  const nav = useNavigate()
  const { user } = useAuth()
  const me = user!.id
  const { map } = useProfileMap()
  const restaurants = useRestaurants().data ?? []
  const [name, setName] = useState<string | null>(null)
  const [pwd, setPwd] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [confirm, setConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)

  const profileName = map.get(me)?.display_name ?? (user!.user_metadata?.name as string | undefined) ?? ''
  const shownName = name ?? profileName

  const saveName = useAppMutation((n: string) => updateDisplayName(me, n), { onSuccess: () => setMsg({ ok: true, text: 'Nombre actualizado.' }) })

  async function changePassword() {
    setMsg(null)
    if (pwd.length < 8) return setMsg({ ok: false, text: 'La contraseña debe tener al menos 8 caracteres.' })
    const { error } = await supabase.auth.updateUser({ password: pwd })
    if (error) return setMsg({ ok: false, text: errMsg(error) })
    setPwd('')
    setMsg({ ok: true, text: 'Contraseña actualizada.' })
  }

  function exportCsv() {
    const blob = new Blob(['﻿' + restaurantsToCsv(restaurants.filter((r) => r.owner_id === me))], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'mis-restaurantes.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function remove() {
    setDeleting(true)
    try {
      await deleteAccount(me)
      nav('/entrar', { replace: true })
    } catch (e) {
      setMsg({ ok: false, text: errMsg(e) })
      setDeleting(false)
    }
  }

  const row = 'flex min-h-14 w-full items-center gap-3 px-4 text-left'
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Ajustes" left={<BackButton to="/compartir" />} />

      <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4">
        <Avatar name={shownName || user!.email} color={personColor(me)} size={56} />
        <div className="min-w-0 flex-1"><div className="truncate text-lg font-bold">{profileName || 'Sin nombre'}</div><div className="truncate text-[13px] text-muted">{user!.email}</div></div>
      </div>

      {msg && (msg.ok ? <InfoNote>{msg.text}</InfoNote> : <ErrorNote>{msg.text}</ErrorNote>)}

      <div className="flex flex-col gap-2.5">
        <Field label="Tu nombre" value={shownName} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        <Button variant="secondary" className="h-11 self-start px-5 text-sm" disabled={!shownName.trim() || shownName.trim() === profileName || saveName.isPending} onClick={() => saveName.mutate(shownName, { onError: (e) => setMsg({ ok: false, text: errMsg(e) }) })}>Guardar nombre</Button>
      </div>

      <div className="flex flex-col gap-2.5">
        <Field label="Nueva contraseña" type="password" autoComplete="new-password" hint="Mínimo 8 caracteres" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <Button variant="secondary" className="h-11 self-start px-5 text-sm" disabled={!pwd} onClick={changePassword}>Cambiar contraseña</Button>
      </div>

      <div>
        <SectionLabel>Tus datos</SectionLabel>
        <Group>
          <button type="button" onClick={exportCsv} className={row}><Download size={20} className="text-muted" /><span className="flex-1"><span className="block text-base">Exportar mis restaurantes</span><span className="block text-[13px] text-muted">Descarga un archivo CSV</span></span><ChevronRight size={18} className="text-muted" /></button>
          <div className="h-px bg-line" />
          <button type="button" onClick={() => nav('/importar')} className={row}><span className="flex-1 text-base">Importar desde Apple Notes</span><ChevronRight size={18} className="text-muted" /></button>
        </Group>
      </div>

      <Group>
        <button type="button" onClick={async () => { await supabase.auth.signOut(); nav('/entrar', { replace: true }) }} className={`${row} font-bold text-tomato`}><LogOut size={20} />Cerrar sesión</button>
      </Group>

      <div className="rounded-2xl border border-line bg-white p-4">
        <div className="text-base font-bold text-tomato">Eliminar cuenta y datos</div>
        <p className="mt-1 mb-3 text-sm leading-snug text-muted">Borra tu cuenta, tus restaurantes, visitas, valoraciones y fotos. No se puede deshacer. Escribe <b>ELIMINAR</b> para confirmar.</p>
        <Field label="Confirmación" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
        <Button variant="danger" className="mt-3 w-full" disabled={confirm !== 'ELIMINAR' || deleting} onClick={remove}>{deleting ? 'Eliminando…' : 'Eliminar mi cuenta'}</Button>
      </div>
      <div className="pb-2 text-center text-xs text-muted">Mesa · versión 0.1</div>
    </div>
  )
}
