import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { LocateMissing } from '../components/LocateMissing'
import { BackButton, Button, ErrorNote, InfoNote, LinkButton, PageHeader, TextArea } from '../components/ui'
import { errMsg, importRestaurants } from '../data/api'
import { useAppMutation, useRestaurants } from '../data/hooks'
import { parseNotes } from '../lib/notes'

export default function ImportPage() {
  const nav = useNavigate()
  const { user } = useAuth()
  const restaurants = useRestaurants().data ?? []
  const [text, setText] = useState('')
  const [cityOverride, setCityOverride] = useState<Record<number, string>>({})
  const [skipped, setSkipped] = useState<Set<number>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<number | null>(null)

  const parsed = useMemo(() => parseNotes(text), [text])
  const rows = parsed.map((p, i) => ({ ...p, city: cityOverride[i] ?? p.city, index: i })).filter((r) => !skipped.has(r.index))
  const cities = new Set(rows.map((r) => r.city).filter(Boolean)).size
  const missingCity = rows.filter((r) => !r.city).length

  const run = useAppMutation(() => importRestaurants(rows.map(({ name, city, maps_url, notes }) => ({ name, city: city?.trim() || null, maps_url, notes }))), { onSuccess: (n) => setDone(n) })

  if (done !== null)
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Importación lista" />
        <InfoNote>Se han creado <b>{done}</b> restaurantes{rows.length - done > 0 ? ` (${rows.length - done} ya existían)` : ''}. Están como pendientes.</InfoNote>
        <p className="m-0 text-sm text-muted">Para verlos en el mapa necesitan ubicación. Puedo buscarla por nombre y ciudad:</p>
        <LocateMissing list={restaurants} ownerId={user!.id} />
        <LinkButton to="/">Ver el mapa</LinkButton>
      </div>
    )

  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader title="Importar notas" left={<BackButton />} />
      <p className="m-0 text-sm leading-relaxed text-muted">Copia tu nota de Apple Notes y pégala aquí. Una línea por restaurante; un título con la ciudad agrupa los de debajo.</p>
      <TextArea label="Texto de la nota" rows={9} value={text} onChange={(e) => { setText(e.target.value); setCityOverride({}); setSkipped(new Set()) }} placeholder={'Madrid\nCasa Marín\nTrattoria Ostia\nSevilla\nEl Rinconcillo'} />

      {rows.length > 0 && (
        <div>
          <div className="mb-2 flex items-baseline justify-between"><span className="text-[13px] font-bold text-muted">Detectados · {rows.length} en {cities} {cities === 1 ? 'ciudad' : 'ciudades'}</span><span className="text-xs text-muted">Edita la ciudad si hace falta</span></div>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {rows.map((r) => (
              <li key={r.index} className="flex min-h-[52px] items-center gap-2.5 rounded-[14px] border border-line bg-white py-1 pr-2 pl-3.5">
                <button type="button" aria-label={`Quitar ${r.name}`} onClick={() => setSkipped(new Set(skipped).add(r.index))} className="flex size-8 shrink-0 items-center justify-center text-olive"><Check size={18} strokeWidth={2.4} /></button>
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold">{r.name}</span>{r.notes && <span className="block truncate text-xs text-muted">{r.notes}</span>}</span>
                <input aria-label={`Ciudad de ${r.name}`} value={r.city ?? ''} onChange={(e) => setCityOverride({ ...cityOverride, [r.index]: e.target.value })} placeholder="Ciudad" className={`h-10 w-28 rounded-lg border px-2.5 text-sm outline-none focus:border-ink ${r.city ? 'border-transparent bg-sand' : 'border-tomato bg-tomato-soft'}`} />
              </li>
            ))}
          </ul>
          {missingCity > 0 && <p className="mt-2 mb-0 text-[13px] text-tomato-dark">{missingCity} sin ciudad: se guardarán igualmente, pero no se podrán ubicar en el mapa.</p>}
        </div>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="fixed inset-x-0 bottom-0 mx-auto flex max-w-xl gap-2.5 bg-paper px-5 pt-3 pb-[max(env(safe-area-inset-bottom),20px)]">
        <Button variant="secondary" className="flex-1" onClick={() => nav(-1)}>Cancelar</Button>
        <Button className="flex-[2]" disabled={rows.length === 0 || run.isPending} onClick={() => { setError(null); run.mutate(undefined, { onError: (e) => setError(errMsg(e)) }) }}>
          {run.isPending ? 'Importando…' : rows.length ? `Importar ${rows.length} restaurantes` : 'Importar'}
        </Button>
      </div>
    </div>
  )
}
