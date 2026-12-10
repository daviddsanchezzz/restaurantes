import { Copy, FileText, Settings, Share2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Avatar, Button, ErrorNote, IconButton, PageHeader, Pill, SectionLabel, Segmented, Spinner, personColor } from '../components/ui'
import { createInvite, deleteInvite, errMsg, removeShare, setShareRole } from '../data/api'
import { useAppMutation, useInvites, useProfileMap, useRestaurants, useShares } from '../data/hooks'

const ROLE_LABEL = { editor: 'Editor/a', viewer: 'Solo ver' } as const

export default function SharePage() {
  const { user } = useAuth()
  const me = user!.id
  const restaurants = useRestaurants().data ?? []
  const shares = useShares()
  const invites = useInvites()
  const { nameOf } = useProfileMap()

  const [role, setRole] = useState<'editor' | 'viewer'>('editor')
  const [reciprocal, setReciprocal] = useState(true)
  const [open, setOpen] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const mine = restaurants.filter((r) => r.owner_id === me)
  const withAccess = (shares.data ?? []).filter((s) => s.owner_id === me)
  const sharedWithMe = (shares.data ?? []).filter((s) => s.member_id === me)

  const create = useAppMutation(() => createInvite(role, reciprocal))
  const changeRole = useAppMutation((a: { member: string; role: 'editor' | 'viewer' }) => setShareRole(me, a.member, a.role))
  const revoke = useAppMutation((a: { owner: string; member: string }) => removeShare(a.owner, a.member))
  const dropInvite = useAppMutation((code: string) => deleteInvite(code))

  const linkFor = (code: string) => `${window.location.origin}/invitacion/${code}`
  async function copy(code: string) {
    try { await navigator.clipboard.writeText(linkFor(code)); setCopied(code); setTimeout(() => setCopied(null), 2000) } catch { setError('No he podido copiar. Copia el enlace a mano.') }
  }
  async function share(code: string) {
    if (navigator.share) await navigator.share({ title: 'Mesa', text: 'Te invito a mis restaurantes en Mesa', url: linkFor(code) }).catch(() => undefined)
    else await copy(code)
  }
  const onError = (e: unknown) => setError(errMsg(e))

  return (
    <div className="flex flex-col gap-4 px-5 pb-6">
      <PageHeader title="Compartir" subtitle="Tus restaurantes son tuyos. Tú decides quién puede verlos." right={<Link to="/ajustes" aria-label="Ajustes" className="flex size-11 items-center justify-center rounded-full border border-line bg-white"><Settings size={22} /></Link>} />

      <div className="rounded-2xl bg-ink px-4 py-3.5 text-paper">
        <div className="font-display text-xl font-semibold">Mis restaurantes</div>
        <div className="mt-0.5 text-[13px] opacity-85">{mine.length} sitios · {mine.filter((r) => r.status === 'visitado').length} visitados · {new Set(mine.map((r) => r.city).filter(Boolean)).size} ciudades</div>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      <div>
        <SectionLabel>Personas con acceso</SectionLabel>
        {shares.isPending && <Spinner />}
        <div className="flex flex-col gap-2.5">
          {withAccess.map((s) => (
            <div key={s.member_id} className="rounded-2xl border border-line bg-white">
              <button type="button" onClick={() => setOpen(open === s.member_id ? null : s.member_id)} aria-expanded={open === s.member_id} className="flex w-full items-center gap-3 px-3.5 py-3 text-left">
                <Avatar name={nameOf(s.member_id)} color={personColor(s.member_id)} size={38} />
                <span className="flex-1"><span className="block text-base font-bold">{nameOf(s.member_id)}</span><span className="block text-[13px] text-muted">{s.role === 'editor' ? 'Añade y valora contigo' : 'Solo puede mirar'}</span></span>
                <Pill tone={s.role === 'editor' ? 'olive' : 'sand'}>{ROLE_LABEL[s.role]}</Pill>
              </button>
              {open === s.member_id && (
                <div className="flex flex-col gap-2.5 border-t border-line p-3.5">
                  <Segmented<'editor' | 'viewer'> label="Permiso" value={s.role} onChange={(r) => changeRole.mutate({ member: s.member_id, role: r }, { onError })} options={[{ value: 'editor', label: 'Puede editar' }, { value: 'viewer', label: 'Solo ver' }]} />
                  <button type="button" onClick={() => { if (window.confirm(`¿Quitar el acceso a ${nameOf(s.member_id)}?`)) revoke.mutate({ owner: me, member: s.member_id }, { onError }) }} className="flex min-h-11 items-center gap-2 text-sm font-bold text-tomato"><Trash2 size={16} />Quitar acceso</button>
                </div>
              )}
            </div>
          ))}
          {shares.isSuccess && withAccess.length === 0 && <p className="m-0 text-sm text-muted">Todavía no has compartido tu colección con nadie.</p>}
        </div>
      </div>

      {sharedWithMe.length > 0 && (
        <div>
          <SectionLabel>Colecciones que comparten contigo</SectionLabel>
          <div className="flex flex-col gap-2.5">
            {sharedWithMe.map((s) => (
              <div key={s.owner_id} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-3">
                <Avatar name={nameOf(s.owner_id)} color={personColor(s.owner_id)} size={38} />
                <span className="flex-1"><span className="block text-base font-bold">{nameOf(s.owner_id)}</span><span className="block text-[13px] text-muted">{restaurants.filter((r) => r.owner_id === s.owner_id).length} sitios · {ROLE_LABEL[s.role]}</span></span>
                <button type="button" onClick={() => { if (window.confirm(`¿Dejar de ver la colección de ${nameOf(s.owner_id)}?`)) revoke.mutate({ owner: s.owner_id, member: me }, { onError }) }} className="min-h-11 px-1 text-sm font-bold text-tomato">Salir</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
        <div className="text-[13px] font-bold text-muted">Invitar a alguien</div>
        <Segmented<'editor' | 'viewer'> label="Permiso de la invitación" value={role} onChange={setRole} options={[{ value: 'editor', label: 'Puede editar' }, { value: 'viewer', label: 'Solo ver' }]} />
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={reciprocal} onChange={(e) => setReciprocal(e.target.checked)} className="size-5 accent-tomato" />
          Quiero ver también sus restaurantes
        </label>
        <Button onClick={() => { setError(null); create.mutate(undefined, { onError }) }} disabled={create.isPending}>{create.isPending ? 'Creando…' : 'Crear enlace de invitación'}</Button>
        {(invites.data ?? []).length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {(invites.data ?? []).map((i) => (
              <li key={i.code} className="flex items-center gap-2 rounded-xl bg-paper p-2.5 pl-3.5">
                <span className="min-w-0 flex-1"><span className="block truncate font-display text-lg font-semibold tracking-wide">{i.code}</span><span className="block text-xs text-muted">{ROLE_LABEL[i.role]} · caduca {new Date(i.expires_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span></span>
                <IconButton label={copied === i.code ? 'Copiado' : 'Copiar enlace'} onClick={() => copy(i.code)}><Copy size={18} /></IconButton>
                <IconButton label="Compartir" onClick={() => share(i.code)}><Share2 size={18} /></IconButton>
                <IconButton label="Anular invitación" onClick={() => dropInvite.mutate(i.code, { onError })}><Trash2 size={18} /></IconButton>
              </li>
            ))}
          </ul>
        )}
        {copied && <div role="status" className="text-sm text-olive">Enlace copiado.</div>}
      </div>

      <Link to="/importar" className="flex flex-col gap-2 rounded-2xl bg-olive-soft p-4 text-olive-dark no-underline">
        <span className="flex items-center gap-2 text-base font-bold text-olive"><FileText size={20} />Importar desde Apple Notes</span>
        <span className="text-sm leading-snug">Pega tus notas, una línea por restaurante. Se crean como pendientes.</span>
      </Link>
    </div>
  )
}
