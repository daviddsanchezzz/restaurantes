import { Shuffle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Chip, LinkButton, PageHeader, SectionLabel, Segmented, Spinner } from '../components/ui'
import { useProfileMap, useRestaurants } from '../data/hooks'
import { distinct } from '../lib/filters'
import { formatDate, priceLabel } from '../lib/format'

export default function WherePage() {
  const nav = useNavigate()
  const q = useRestaurants()
  const { nameOf } = useProfileMap()
  const [city, setCity] = useState<string | null>(null)
  const [cuisine, setCuisine] = useState<string | null>(null)
  const [maxPrice, setMaxPrice] = useState(0)
  const [seed, setSeed] = useState(() => Math.random())

  const pending = useMemo(() => (q.data ?? []).filter((r) => r.status === 'pendiente'), [q.data])
  const cities = useMemo(() => distinct(pending, (r) => r.city), [pending])
  const cuisines = useMemo(() => distinct(pending.filter((r) => !city || r.city === city), (r) => r.cuisine).slice(0, 8), [pending, city])
  const pool = useMemo(
    () => pending.filter((r) => (!city || r.city === city) && (!cuisine || r.cuisine === cuisine) && (!maxPrice || !r.price || r.price <= maxPrice)),
    [pending, city, cuisine, maxPrice],
  )
  const idx = pool.length ? Math.min(pool.length - 1, Math.floor(seed * pool.length)) : -1
  const pick = idx >= 0 ? pool[idx] : null

  const roll = () => {
    if (pool.length < 2) return
    let n = Math.floor(Math.random() * (pool.length - 1))
    if (n >= idx) n++
    setSeed((n + 0.5) / pool.length)
  }

  if (q.isPending) return <Spinner />

  return (
    <div className="flex flex-col gap-4 px-5 pb-6">
      <PageHeader title="¿Dónde vamos?" subtitle="Elige filtros y te proponemos un pendiente." />
      {cities.length > 0 && (
        <div>
          <SectionLabel>Ciudad</SectionLabel>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5">
            <Chip selected={!city} onClick={() => { setCity(null); setCuisine(null) }}>Cualquiera</Chip>
            {cities.map((c) => <Chip key={c} selected={city === c} onClick={() => { setCity(city === c ? null : c); setCuisine(null) }}>{c}</Chip>)}
          </div>
        </div>
      )}
      {cuisines.length > 0 && (
        <div>
          <SectionLabel>Cocina</SectionLabel>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5">
            <Chip selected={!cuisine} onClick={() => setCuisine(null)}>Cualquiera</Chip>
            {cuisines.map((c) => <Chip key={c} selected={cuisine === c} onClick={() => setCuisine(cuisine === c ? null : c)}>{c}</Chip>)}
          </div>
        </div>
      )}
      <div>
        <SectionLabel>Precio máximo</SectionLabel>
        <Segmented<number> label="Precio máximo" value={maxPrice} onChange={setMaxPrice} options={[{ value: 1, label: '€' }, { value: 2, label: '€€' }, { value: 3, label: '€€€' }, { value: 0, label: 'Da igual' }]} />
      </div>

      {pick ? (
        <>
          <div className="flex flex-col gap-1.5 rounded-3xl border border-line bg-white p-5 shadow-[0_8px_24px_rgba(35,26,20,.08)]">
            <div className="text-xs font-bold tracking-wider text-olive uppercase">Te sugerimos</div>
            <h2 className="m-0 font-display text-[32px] leading-[1.1] font-semibold">{pick.name}</h2>
            <div className="text-sm text-muted">{[pick.cuisine, pick.city, priceLabel(pick.price)].filter(Boolean).join(' · ')}</div>
            <div className="mt-2.5 rounded-xl bg-paper p-3 text-sm leading-snug">
              Guardado por {nameOf(pick.created_by)} el {formatDate(pick.created_at, { day: 'numeric', month: 'short' })}.{pick.notes ? ` “${pick.notes}”` : ''}
            </div>
            <div className="mt-1 text-[13px] text-muted">{pool.length} {pool.length === 1 ? 'pendiente cumple' : 'pendientes cumplen'} estos filtros</div>
          </div>
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-[2]" onClick={roll} disabled={pool.length < 2}><Shuffle size={20} />Otro sitio</Button>
            <Button className="flex-[3]" onClick={() => nav(`/r/${pick.id}`)}>¡Vamos!</Button>
          </div>
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-line px-5 py-10 text-center">
          <p className="m-0 mb-4 text-[15px] text-muted">{pending.length === 0 ? 'No tienes restaurantes pendientes. ¡Guarda alguno!' : 'Ningún pendiente cumple estos filtros.'}</p>
          {pending.length === 0 && <LinkButton to="/nuevo" className="mx-auto w-fit">Añadir restaurante</LinkButton>}
        </div>
      )}
    </div>
  )
}
