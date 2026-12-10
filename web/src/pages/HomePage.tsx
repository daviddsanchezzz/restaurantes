import { LocateFixed, Search, SlidersHorizontal, FileText, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FilterSheet } from '../components/FilterSheet'
import { MapView } from '../components/MapView'
import { Chip, LinkButton, Pill, ScoreBadge, Spinner, Tile, cx } from '../components/ui'
import { useRestaurants } from '../data/hooks'
import { activeFilterCount, applyFilters, distinct, useFilters } from '../lib/filters'
import { priceLabel } from '../lib/format'

const Dot = ({ c }: { c: string }) => <span className="mr-2 inline-block size-2.5 rounded-full" style={{ background: c }} />

export default function HomePage() {
  const q = useRestaurants()
  const { filters, setFilters } = useFilters()
  const [selected, setSelected] = useState<string | null>(null)
  const [sheet, setSheet] = useState(false)
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null)
  const [geoError, setGeoError] = useState(false)

  const all = useMemo(() => q.data ?? [], [q.data])
  const filtered = useMemo(() => applyFilters(all, filters), [all, filters])
  const cities = useMemo(() => distinct(all, (r) => r.city).slice(0, 8), [all])
  const located = filtered.filter((r) => r.lat != null)
  const missing = filtered.length - located.length
  const sel = filtered.find((r) => r.id === selected)
  const nFilters = activeFilterCount(filters)

  function locate() {
    setGeoError(false)
    if (!navigator.geolocation) return setGeoError(true)
    navigator.geolocation.getCurrentPosition(
      (p) => setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setGeoError(true),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  if (q.isPending) return <div className="grid min-h-dvh place-items-center"><Spinner /></div>
  if (q.isError) return <div className="p-6 text-sm text-tomato-dark">No se han podido cargar tus restaurantes. Recarga la página.</div>

  const empty = all.length === 0

  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(65px+env(safe-area-inset-bottom))]">
      <MapView className="absolute inset-0" items={filtered} selectedId={selected} onSelect={setSelected} userPos={userPos} padding={{ top: 140, bottom: sel ? 230 : 90 }} />

      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto flex max-w-xl flex-col gap-2.5 px-4 pt-[max(env(safe-area-inset-top),16px)]">
        <div className="pointer-events-auto flex gap-2">
          <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[14px] bg-white px-3.5 shadow-[0_2px_10px_rgba(35,26,20,.16)]">
            <Search size={20} className="text-muted" />
            <input aria-label="Buscar en el mapa" value={filters.q} onChange={(e) => setFilters({ q: e.target.value })} placeholder="Buscar en el mapa…" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          </label>
          <button type="button" aria-label="Filtros" onClick={() => setSheet(true)} className="relative flex size-12 items-center justify-center rounded-[14px] bg-white shadow-[0_2px_10px_rgba(35,26,20,.16)]">
            <SlidersHorizontal size={22} />
            {nFilters > 0 && <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-tomato text-[11px] font-bold text-white">{nFilters}</span>}
          </button>
        </div>
        {!empty && (
          <div className="pointer-events-auto -mx-4 flex gap-2 overflow-x-auto px-4 pb-1.5 [&>button]:shadow-[0_2px_8px_rgba(35,26,20,.12)]">
            {cities.map((c) => <Chip key={c} selected={filters.city === c} onClick={() => setFilters({ city: filters.city === c ? null : c })}>{c}</Chip>)}
            <Chip selected={filters.status === 'pendiente'} onClick={() => setFilters({ status: filters.status === 'pendiente' ? 'todos' : 'pendiente' })}><Dot c="#B83F24" />Pendientes</Chip>
            <Chip selected={filters.status === 'visitado'} onClick={() => setFilters({ status: filters.status === 'visitado' ? 'todos' : 'visitado' })}><Dot c="#3F5B3A" />Visitados</Chip>
          </div>
        )}
      </div>

      {!empty && (
        <button type="button" aria-label="Mi ubicación" onClick={locate} className={cx('absolute right-4 flex size-12 items-center justify-center rounded-full bg-white shadow-[0_2px_10px_rgba(35,26,20,.2)]', sel ? 'bottom-[200px]' : 'bottom-5')}>
          <LocateFixed size={24} className={userPos ? 'text-[#2F6FDB]' : ''} />
        </button>
      )}
      {geoError && <div role="alert" className="absolute inset-x-4 bottom-24 mx-auto max-w-xl rounded-xl bg-white px-4 py-2.5 text-sm shadow-lg">No he podido obtener tu ubicación. Revisa los permisos del navegador.</div>}

      {!empty && missing > 0 && !sel && (
        <Link to="/lista" className="absolute bottom-5 left-4 flex h-9 items-center rounded-full bg-white px-3.5 text-[13px] font-medium text-muted no-underline shadow-[0_2px_8px_rgba(35,26,20,.15)]">
          {missing} sin ubicación en el mapa
        </Link>
      )}

      {sel && (
        <div className="absolute inset-x-4 bottom-4 mx-auto max-w-xl rounded-[20px] bg-white p-3.5 shadow-[0_8px_24px_rgba(35,26,20,.2)]">
          <div className="flex items-center gap-3">
            <Tile name={sel.name} cuisine={sel.cuisine} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[17px] font-bold">{sel.name}</div>
              <div className="truncate text-[13px] text-muted">{[sel.cuisine, priceLabel(sel.price), sel.city].filter(Boolean).join(' · ')}</div>
            </div>
            {sel.status === 'visitado' ? <ScoreBadge score={sel.avg_score} /> : <Pill>Pendiente</Pill>}
          </div>
          <div className="mt-3 flex gap-2.5">
            <LinkButton to={`/r/${sel.id}`} className="flex-1">Ver ficha</LinkButton>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${sel.lat},${sel.lng}`} target="_blank" rel="noreferrer" className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[14px] border border-line bg-white text-base font-bold">Cómo llegar</a>
          </div>
        </div>
      )}

      {empty && (
        <div className="absolute inset-x-4 bottom-4 mx-auto max-w-xl rounded-3xl bg-white p-5 shadow-[0_8px_24px_rgba(35,26,20,.2)]">
          <h2 className="m-0 font-display text-[26px] leading-tight font-semibold">Tu mapa está vacío</h2>
          <p className="mt-1.5 mb-4 text-sm leading-relaxed text-muted">Trae lo que tienes en Apple Notes o añade el primer restaurante. Cada sitio aparecerá aquí con su pin.</p>
          <div className="flex flex-col gap-2.5">
            <LinkButton to="/importar"><FileText size={20} />Importar desde Apple Notes</LinkButton>
            <LinkButton to="/nuevo" variant="secondary"><Plus size={20} />Añadir el primero</LinkButton>
          </div>
        </div>
      )}

      <FilterSheet open={sheet} onClose={() => setSheet(false)} all={all} count={filtered.length} />
    </div>
  )
}
