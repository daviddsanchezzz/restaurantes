import { Camera, ExternalLink, Pencil, Star, Trash2 } from 'lucide-react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { MapView } from '../components/MapView'
import { BackButton, Avatar, Pill, SectionLabel, Spinner, Stars, personColor, ErrorNote } from '../components/ui'
import { deleteRestaurant, setStatus, type VisitFull } from '../data/api'
import { useAppMutation, useCanEdit, usePhotoUrls, useProfileMap, useRestaurant, useVisits } from '../data/hooks'
import { formatDate, formatScore, mapsLink, priceLabel, tileColors } from '../lib/format'

function VisitBlock({ v, me, nameOf }: { v: VisitFull; me: string; nameOf: (id: string) => string }) {
  const mine = v.ratings.find((r) => r.user_id === me)
  const paths = v.visit_photos.map((p) => p.path)
  const urls = usePhotoUrls(paths).data ?? {}
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="m-0 font-display text-lg font-semibold">{formatDate(v.visited_on, { day: 'numeric', month: 'long', year: 'numeric' })}</h3>
        {!mine && <Link to={`/r/${v.restaurant_id}/valorar?visit=${v.id}`} className="flex min-h-11 items-center text-sm font-bold text-tomato">Añadir mi nota</Link>}
      </div>
      <div className="flex flex-col gap-3">
        {v.ratings.map((r) => (
          <div key={r.id} className="flex items-start gap-3">
            <span className="mt-0.5"><Avatar name={nameOf(r.user_id)} color={personColor(r.user_id)} size={34} /></span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-bold">{r.user_id === me ? 'Tú' : nameOf(r.user_id)}</span>
                <span className="flex items-center gap-2"><Stars value={r.score} /><b className="text-[15px]">{formatScore(r.score)}</b></span>
              </div>
              {(r.food || r.ambience || r.price_value) && (
                <div className="mt-0.5 text-xs text-muted">{[r.food && `Comida ${r.food}/5`, r.ambience && `Ambiente ${r.ambience}/5`, r.price_value && `Precio ${r.price_value}/5`].filter(Boolean).join(' · ')}</div>
              )}
            </div>
          </div>
        ))}
        {v.ratings.length === 0 && <p className="m-0 text-sm text-muted">Aún nadie ha puntuado esta visita.</p>}
        {v.comment && <p className="m-0 text-sm leading-relaxed text-muted">“{v.comment}”</p>}
        {v.dishes.length > 0 && <div className="flex flex-wrap gap-1.5">{v.dishes.map((d) => <Pill key={d} tone="olive">{d}</Pill>)}</div>}
        {paths.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {paths.map((p) => (urls[p] ? <a key={p} href={urls[p]} target="_blank" rel="noreferrer"><img src={urls[p]} alt="Foto de la visita" loading="lazy" className="aspect-square w-full rounded-xl object-cover" /></a> : <div key={p} className="grid aspect-square place-items-center rounded-xl bg-sand text-muted"><Camera size={20} /></div>))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function DetailPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const me = user!.id
  const q = useRestaurant(id)
  const visitsQ = useVisits(id)
  const { nameOf } = useProfileMap()
  const r = q.data
  const canEdit = useCanEdit(r?.owner_id)
  const isOwner = r?.owner_id === me

  const status = useAppMutation((s: 'pendiente' | 'descartado') => setStatus(id!, s))
  const remove = useAppMutation(() => deleteRestaurant(id!), { onSuccess: () => nav('/', { replace: true }) })

  if (q.isPending) return <div className="pt-10"><Spinner /></div>
  if (!r) return <div className="pt-10"><ErrorNote>No encuentro este restaurante. Puede que ya no lo compartan contigo.</ErrorNote></div>

  const visits = visitsQ.data ?? []
  const dishes = [...new Set(visits.flatMap((v) => v.dishes))]
  const { bg } = tileColors(r.cuisine ?? r.name)
  const meta = [r.city, priceLabel(r.price), r.address?.split(',').slice(0, 2).join(',')].filter(Boolean).join(' · ')

  return (
    <div className="-mx-5 flex flex-col">
      <div className="flex min-h-44 flex-col justify-between px-5 pt-4 pb-5" style={{ background: bg }}>
        <BackButton to="/lista" />
        <div className="mt-6">
          {r.cuisine && <span className="inline-block rounded-[10px] bg-tomato px-2.5 py-0.5 text-xs font-bold text-white">{r.cuisine}</span>}
          <h1 className="mt-2 mb-0 font-display text-[34px] leading-[1.1] font-semibold">{r.name}</h1>
          {meta && <div className="mt-1 text-sm text-[#5B4A40]">{meta}</div>}
        </div>
      </div>

      <div className="flex flex-col gap-3.5 px-5 pt-4">
        <div className="flex items-center gap-2 text-sm">
          {r.status === 'visitado' && <><span className="font-bold text-olive">Visitado{r.last_visit ? ` el ${formatDate(r.last_visit)}` : ''}</span><span className="text-muted">· {r.visits_count} {r.visits_count === 1 ? 'visita' : 'visitas'}{r.avg_score != null ? ` · media ${formatScore(r.avg_score)}` : ''}</span></>}
          {r.status === 'pendiente' && <Pill>Pendiente de ir</Pill>}
          {r.status === 'descartado' && <Pill tone="sand">Descartado</Pill>}
          {r.owner_id !== me && <span className="ml-auto text-xs text-muted">de {nameOf(r.owner_id)}</span>}
        </div>

        {r.lat != null && r.lng != null && (
          <MapView className="relative h-28 overflow-hidden rounded-2xl border border-line" items={[r]} interactive={false} selectedId={r.id} padding={{ top: 10, bottom: 10 }} />
        )}

        <div className="flex gap-2.5">
          <a href={mapsLink(r)} target="_blank" rel="noreferrer" className="flex h-[52px] flex-[3] items-center justify-center gap-2 rounded-[14px] bg-tomato text-base font-bold text-white no-underline"><ExternalLink size={20} />Abrir en Maps</a>
          {canEdit && <Link to={`/r/${r.id}/valorar`} className="flex h-[52px] flex-[2] items-center justify-center gap-2 rounded-[14px] border border-line bg-white text-base font-bold no-underline"><Star size={20} />{r.status === 'visitado' ? 'Nueva visita' : 'Ya fuimos'}</Link>}
        </div>

        {visits.map((v) => <VisitBlock key={v.id} v={v} me={me} nameOf={(uid) => nameOf(uid)} />)}
        {r.status === 'pendiente' && visits.length === 0 && <p className="m-0 rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">Aún no habéis ido. Cuando vayáis, pulsa “Ya fuimos” para puntuarlo.</p>}

        {dishes.length > 0 && <div><SectionLabel>Lo que repetiríamos</SectionLabel><div className="flex flex-wrap gap-2">{dishes.map((d) => <Pill key={d} tone="olive">{d}</Pill>)}</div></div>}
        {r.notes && <p className="m-0 text-sm leading-relaxed text-muted"><b className="text-ink">Notas.</b> {r.notes}</p>}

        {canEdit && (
          <div className="mt-2 flex flex-wrap gap-x-5 border-t border-line pt-2">
            <Link to={`/r/${r.id}/editar`} className="flex min-h-11 items-center gap-1.5 text-sm font-bold no-underline"><Pencil size={16} />Editar</Link>
            {r.status !== 'visitado' && (
              <button type="button" disabled={status.isPending} onClick={() => status.mutate(r.status === 'descartado' ? 'pendiente' : 'descartado')} className="flex min-h-11 items-center text-sm font-bold">
                {r.status === 'descartado' ? 'Recuperar' : 'Descartar'}
              </button>
            )}
            {isOwner && (
              <button type="button" disabled={remove.isPending} onClick={() => { if (window.confirm(`¿Eliminar “${r.name}” y todas sus visitas? No se puede deshacer.`)) remove.mutate(undefined) }} className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-tomato"><Trash2 size={16} />Eliminar</button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
