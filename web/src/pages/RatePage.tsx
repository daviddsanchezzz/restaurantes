import { Camera, X } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { BackButton, Button, Chip, Dots, ErrorNote, Field, PageHeader, SectionLabel, Spinner, StarsInput, TextArea } from '../components/ui'
import { errMsg, saveVisit, type VisitFull } from '../data/api'
import { useAppMutation, useCanEdit, useProfileMap, useRestaurant, useVisits } from '../data/hooks'
import { formatScore, today } from '../lib/format'

function RateForm({ restaurantId, existing }: { restaurantId: string; existing?: VisitFull }) {
  const nav = useNavigate()
  const { user } = useAuth()
  const me = user!.id
  const r = useRestaurant(restaurantId).data!
  const { nameOf } = useProfileMap()
  const mine = existing?.ratings.find((x) => x.user_id === me)

  const [date, setDate] = useState(existing?.visited_on ?? today())
  const [score, setScore] = useState(mine?.score ?? 0)
  const [food, setFood] = useState<number | null>(mine?.food ?? null)
  const [ambience, setAmbience] = useState<number | null>(mine?.ambience ?? null)
  const [priceValue, setPriceValue] = useState<number | null>(mine?.price_value ?? null)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [dishes, setDishes] = useState<string[]>(existing?.dishes ?? [])
  const [dish, setDish] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])

  const save = useAppMutation(saveVisit, { onSuccess: () => nav(`/r/${restaurantId}`, { replace: true }) })

  const addDish = () => {
    const d = dish.trim()
    if (d && !dishes.includes(d)) setDishes([...dishes, d])
    setDish('')
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (score < 0.5) return setError('Pon tu nota con las estrellas.')
    save.mutate(
      { userId: me, restaurant: r, visitId: existing?.id, visited_on: date, comment, dishes, rating: { score, food, ambience, price_value: priceValue }, files },
      { onError: (err) => setError(errMsg(err)) },
    )
  }

  const others = (existing?.ratings ?? []).filter((x) => x.user_id !== me)

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <PageHeader title="Valorar visita" subtitle={r.name} left={<BackButton />} />
      {!existing && <Field label="Fecha" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />}

      <div className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4">
        <div className="flex items-center justify-between"><span className="text-[15px] font-bold">Tu nota</span><b className="font-display text-[22px]">{score ? formatScore(score) : '–'}</b></div>
        <StarsInput value={score} onChange={setScore} />
        <Dots label="Comida" value={food} onChange={setFood} />
        <Dots label="Ambiente" value={ambience} onChange={setAmbience} />
        <Dots label="Precio" value={priceValue} onChange={setPriceValue} />
      </div>

      {others.length > 0 && (
        <div className="text-sm text-muted">{others.map((o) => `${nameOf(o.user_id)}: ${formatScore(o.score)}`).join(' · ')}</div>
      )}

      {!existing && (
        <>
          <TextArea label="Comentario" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Qué tal fue" />
          <div>
            <SectionLabel>Lo que repetiríamos</SectionLabel>
            <div className="flex flex-wrap gap-2">
              {dishes.map((d) => <Chip key={d} selected onClick={() => setDishes(dishes.filter((x) => x !== d))}>{d} ×</Chip>)}
            </div>
            <div className="mt-2 flex gap-2">
              <input aria-label="Añadir plato" value={dish} onChange={(e) => setDish(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addDish() } }} placeholder="Escribe un plato" className="h-11 min-w-0 flex-1 rounded-[14px] border border-line bg-white px-3.5 text-[15px] outline-none focus:border-ink" />
              <Button variant="secondary" className="h-11 px-4 text-sm" onClick={addDish}>Añadir</Button>
            </div>
          </div>
        </>
      )}

      <div>
        <SectionLabel>Fotos</SectionLabel>
        <div className="grid grid-cols-3 gap-2.5">
          {previews.map((src, i) => (
            <div key={src} className="relative">
              <img src={src} alt={`Foto ${i + 1}`} className="aspect-square w-full rounded-[14px] object-cover" />
              <button type="button" aria-label="Quitar foto" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-ink/70 text-white"><X size={16} /></button>
            </div>
          ))}
          <button type="button" aria-label="Añadir foto" onClick={() => fileInput.current?.click()} className="flex aspect-square items-center justify-center rounded-[14px] border-[1.5px] border-line bg-white text-muted"><Camera size={28} /></button>
        </div>
        <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { setFiles([...files, ...Array.from(e.target.files ?? [])].slice(0, 9)); e.target.value = '' }} />
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-xl bg-paper px-5 pt-3 pb-[max(env(safe-area-inset-bottom),20px)]">
        <Button type="submit" className="w-full" disabled={save.isPending}>{save.isPending ? 'Guardando…' : 'Guardar visita'}</Button>
      </div>
    </form>
  )
}

export default function RatePage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const visitId = params.get('visit')
  const r = useRestaurant(id)
  const visits = useVisits(id)
  const canEdit = useCanEdit(r.data?.owner_id)
  if (!id || r.isPending || visits.isPending) return <Spinner />
  if (!r.data) return <ErrorNote>No encuentro este restaurante.</ErrorNote>
  if (!canEdit) return <ErrorNote>Solo tienes acceso de lectura a este restaurante.</ErrorNote>
  const existing = visitId ? visits.data?.find((v) => v.id === visitId) : undefined
  return <RateForm key={existing?.id ?? 'new'} restaurantId={id} existing={existing} />
}
