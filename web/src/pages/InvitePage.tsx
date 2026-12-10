import { useQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { AuthHero } from '../components/AuthHero'
import { Avatar, Button, ErrorNote, LinkButton, Spinner } from '../components/ui'
import { acceptInvite, errMsg, invitePreview } from '../data/api'
import { useAppMutation } from '../data/hooks'

export default function InvitePage() {
  const { codigo = '' } = useParams()
  const { user, loading } = useAuth()
  const nav = useNavigate()
  const next = encodeURIComponent(`/invitacion/${codigo}`)
  const [error, setError] = useState<string | null>(null)

  const preview = useQuery({ queryKey: ['invite', codigo], queryFn: () => invitePreview(codigo), enabled: !!user, retry: false })
  const accept = useAppMutation(() => acceptInvite(codigo), { onSuccess: () => nav('/', { replace: true }) })

  if (loading) return <div className="grid min-h-dvh place-items-center"><Spinner /></div>
  const p = preview.data

  return (
    <main className="mx-auto min-h-dvh max-w-md pb-32">
      <AuthHero />
      <div className="px-6">
        {p && <div className="-mt-9 mb-3 flex"><Avatar name={p.owner_name} size={68} className="border-4" /></div>}
        <div className={p ? '' : 'pt-6'}>
          <h1 className="m-0 font-display text-3xl leading-tight font-semibold">
            {p ? `${p.owner_name} te invita a sus restaurantes` : 'Te han invitado a compartir restaurantes'}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">Podrás ver su mapa, añadir sitios y valorar los que visitéis juntos.</p>
        </div>

        {!user && <p className="mt-4 text-sm text-muted">Entra o crea una cuenta para aceptar la invitación.</p>}
        {user && preview.isPending && <Spinner />}
        {user && !preview.isPending && !p && <div className="mt-4"><ErrorNote>Esta invitación no existe, ya se usó o ha caducado. Pide una nueva.</ErrorNote></div>}
        {p && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-line bg-white p-3"><div className="font-display text-2xl font-semibold">{p.restaurants}</div><div className="text-[13px] text-muted">sitios guardados</div></div>
              <div className="rounded-2xl border border-line bg-white p-3"><div className="font-display text-2xl font-semibold">{p.role === 'editor' ? 'Editor' : 'Solo ver'}</div><div className="text-[13px] text-muted">tu acceso</div></div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl bg-olive-soft px-3.5 py-3 text-sm text-olive-dark">
              <Check size={18} className="mt-0.5 shrink-0 text-olive" />
              {p.role === 'editor' ? 'Podrás añadir restaurantes y valorar las visitas.' : 'Podrás mirar su mapa y sus valoraciones, sin modificar nada.'}
              {p.reciprocal && ' Tú también compartirás tu colección con esta persona.'}
            </div>
          </div>
        )}
        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
      </div>

      <div className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md gap-2.5 bg-paper px-6 pt-3 pb-[max(env(safe-area-inset-bottom),20px)]">
        {!user ? (
          <>
            <LinkButton to={`/entrar?next=${next}`} variant="secondary" className="flex-1">Entrar</LinkButton>
            <LinkButton to={`/registro?next=${next}`} className="flex-[2]">Crear cuenta</LinkButton>
          </>
        ) : (
          <>
            <Link to="/" className="flex h-[52px] flex-1 items-center justify-center rounded-[14px] border border-line bg-white text-base font-bold">Ahora no</Link>
            <Button className="flex-[2]" disabled={!p || accept.isPending} onClick={() => { setError(null); accept.mutate(undefined, { onError: (e) => setError(errMsg(e)) }) }}>
              {accept.isPending ? 'Aceptando…' : 'Aceptar y entrar'}
            </Button>
          </>
        )}
      </div>
    </main>
  )
}
