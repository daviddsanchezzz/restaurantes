import { Link2, MapPin, Search } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { BackButton, Button, Chip, ErrorNote, Field, InfoNote, PageHeader, SectionLabel, Segmented, Spinner, TextArea } from '../components/ui'
import { errMsg, saveRestaurant, type Restaurant } from '../data/api'
import { useAppMutation, useCanEdit, useProfileMap, useRestaurant, useRestaurants, useWritableOwners } from '../data/hooks'
import { useAuth } from '../auth/AuthProvider'
import { distinct } from '../lib/filters'
import { geocode, isMapsLink, resolveMapsLink, reverseGeocode } from '../lib/maps'

const DEFAULT_CUISINES = ['Tapas', 'Italiana', 'Japonesa', 'Mexicana', 'Parrilla', 'Vegetariana', 'Pizzería', 'Hamburguesas', 'Asiática', 'Mediterránea', 'Marisquería', 'Cafetería']

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del restaurante'),
  city: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(2000).optional(),
})

function RestaurantForm({ initial }: { initial?: Restaurant }) {
  const nav = useNavigate()
  const { user } = useAuth()
  const allData = useRestaurants().data
  const writable = useWritableOwners()
  const { nameOf } = useProfileMap()

  const [link, setLink] = useState(initial?.maps_url ?? '')
  const [name, setName] = useState(initial?.name ?? '')
  const [city, setCity] = useState(initial?.city ?? '')
  const [country, setCountry] = useState(initial?.country ?? '')
  const [address, setAddress] = useState(initial?.address ?? '')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(initial?.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null)
  const [cuisine, setCuisine] = useState(initial?.cuisine ?? '')
  const [customCuisine, setCustomCuisine] = useState(false)
  const [price, setPrice] = useState(initial?.price ?? 0)
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [owner, setOwner] = useState(initial?.owner_id ?? user!.id)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [found, setFound] = useState<string | null>(null)

  const cuisines = useMemo(() => {
    const own = distinct(allData ?? [], (r) => r.cuisine)
    return [...own, ...DEFAULT_CUISINES.filter((c) => !own.includes(c))].slice(0, 14)
  }, [allData])

  const save = useAppMutation((v: Parameters<typeof saveRestaurant>) => saveRestaurant(...v), {
    onSuccess: (id) => nav(`/r/${id}`, { replace: true }),
  })

  async function placeFromCoords(lat: number, lng: number) {
    setCoords({ lat, lng })
    const rev = await reverseGeocode(lat, lng)
    if (rev) {
      setCity((c) => c || rev.city || '')
      setCountry((c) => c || rev.country || '')
      setAddress((a) => a || rev.address || '')
    }
  }

  async function onLink(raw: string) {
    const value = raw.trim()
    setError(null)
    setFound(null)
    if (!value) return
    if (!isMapsLink(value)) return setError('Ese enlace no parece de Google Maps.')
    setBusy('link')
    try {
      const info = await resolveMapsLink(value)
      setLink(info.url)
      if (info.name && !name.trim()) setName(info.name)
      if (info.lat != null && info.lng != null) {
        await placeFromCoords(info.lat, info.lng)
        setFound(`${info.name ?? 'Ubicación'} · coordenadas encontradas`)
      } else if (info.name) {
        const place = await geocode(`${info.name} ${city}`.trim())
        if (place) {
          await placeFromCoords(place.lat, place.lng)
          setFound(`${info.name} · ubicación aproximada`)
        } else setFound(`${info.name} · sin coordenadas (se podrá ubicar luego)`)
      }
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(null)
    }
  }

  async function searchPlace() {
    setError(null)
    if (!name.trim()) return setError('Escribe el nombre para buscarlo en el mapa.')
    setBusy('search')
    const place = await geocode([name, city].filter(Boolean).join(', '))
    setBusy(null)
    if (!place) return setError('No lo encuentro en el mapa. Prueba a pegar el enlace de Google Maps.')
    await placeFromCoords(place.lat, place.lng)
    setFound(`${name.trim()} · ubicación encontrada`)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const parsed = schema.safeParse({ name, city, notes })
    if (!parsed.success) return setError(parsed.error.issues[0].message)
    const payload = {
      name: parsed.data.name,
      city: parsed.data.city || null,
      country: country.trim() || null,
      address: address.trim() || null,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      maps_url: link.trim() || null,
      cuisine: cuisine.trim() || null,
      price: price || null,
      notes: parsed.data.notes || null,
      ...(initial ? {} : { owner_id: owner }),
    }
    save.mutate([payload, initial?.id], { onError: (err) => setError(errMsg(err)) })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4.5" noValidate>
      <PageHeader title={initial ? 'Editar restaurante' : 'Añadir sitio'} left={<BackButton />} />

      <div>
        <Field label="Enlace de Google Maps" icon={<Link2 size={20} />} placeholder="Pega aquí el enlace" value={link} inputMode="url"
          onChange={(e) => setLink(e.target.value)} onBlur={(e) => onLink(e.target.value)} onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t) { e.preventDefault(); setLink(t); void onLink(t) } }} />
        {busy === 'link' && <div className="mt-2"><Spinner label="Leyendo el enlace…" /></div>}
        {found && !busy && <div className="mt-2"><InfoNote>{found}</InfoNote></div>}
      </div>

      <Field label="Nombre" value={name} onChange={(e) => setName(e.target.value)} placeholder="Casa Marín" autoComplete="off" />
      <div>
        <Field label="Ciudad" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Madrid" autoComplete="off" />
        {!coords && (
          <button type="button" onClick={searchPlace} disabled={busy === 'search'} className="mt-2 flex min-h-11 items-center gap-2 text-sm font-bold text-tomato">
            <Search size={18} />{busy === 'search' ? 'Buscando…' : 'Buscar en el mapa por nombre y ciudad'}
          </button>
        )}
        {coords && <div className="mt-2 flex items-center gap-1.5 text-[13px] text-olive"><MapPin size={16} />Ubicado en el mapa{address ? ` · ${address.split(',').slice(0, 3).join(',')}` : ''}</div>}
      </div>

      <div>
        <SectionLabel>Tipo de comida</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {cuisines.map((c) => <Chip key={c} selected={cuisine === c && !customCuisine} onClick={() => { setCustomCuisine(false); setCuisine(cuisine === c ? '' : c) }}>{c}</Chip>)}
          <Chip selected={customCuisine} onClick={() => { setCustomCuisine(true); setCuisine('') }}>+ Otra</Chip>
        </div>
        {customCuisine && <div className="mt-2"><Field label="Otro tipo de comida" value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="Etíope" autoFocus /></div>}
      </div>

      <div>
        <SectionLabel>Precio</SectionLabel>
        <Segmented<number> label="Precio" value={price} onChange={setPrice} options={[{ value: 0, label: '–' }, { value: 1, label: '€' }, { value: 2, label: '€€' }, { value: 3, label: '€€€' }, { value: 4, label: '€€€€' }]} />
      </div>

      <TextArea label="Notas" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Quién nos lo recomendó, qué pedir…" />

      {!initial && writable.length > 1 && (
        <div>
          <SectionLabel>Guardar en</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {writable.map((id) => <Chip key={id} selected={owner === id} onClick={() => setOwner(id)}>{id === user!.id ? 'Mi colección' : `De ${nameOf(id)}`}</Chip>)}
          </div>
        </div>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-xl bg-paper px-5 pt-3 pb-[max(env(safe-area-inset-bottom),20px)]">
        <Button type="submit" className="w-full" disabled={save.isPending || busy !== null}>{save.isPending ? 'Guardando…' : initial ? 'Guardar cambios' : 'Guardar restaurante'}</Button>
      </div>
    </form>
  )
}

export default function RestaurantFormPage() {
  const { id } = useParams()
  const q = useRestaurant(id)
  const canEdit = useCanEdit(q.data?.owner_id)
  if (!id) return <RestaurantForm />
  if (q.isPending) return <Spinner />
  if (!q.data) return <ErrorNote>No encuentro este restaurante.</ErrorNote>
  if (!canEdit) return <ErrorNote>Solo puedes mirar este restaurante, no editarlo.</ErrorNote>
  return <RestaurantForm initial={q.data} />
}
