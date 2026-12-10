import { Search, SlidersHorizontal, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { FilterSheet } from '../components/FilterSheet'
import { LocateMissing } from '../components/LocateMissing'
import { RestaurantCard } from '../components/RestaurantCard'
import { Avatar, Chip, LinkButton, Segmented, Spinner, personColor } from '../components/ui'
import { useProfileMap, useRestaurants, useShares } from '../data/hooks'
import { activeFilterCount, applyFilters, distinct, useFilters, type StatusFilter } from '../lib/filters'

export default function ListPage() {
  const { user } = useAuth()
  const me = user!.id
  const q = useRestaurants()
  const shares = useShares()
  const { nameOf } = useProfileMap()
  const { filters, setFilters } = useFilters()
  const [sheet, setSheet] = useState(false)

  const all = useMemo(() => q.data ?? [], [q.data])
  const list = useMemo(() => applyFilters(all, filters), [all, filters])
  const cities = useMemo(() => distinct(all, (r) => r.city), [all])
  const people = useMemo(() => {
    const ids = new Set<string>()
    for (const s of shares.data ?? []) ids.add(s.owner_id === me ? s.member_id : s.owner_id)
    return [...ids]
  }, [shares.data, me])
  const nFilters = activeFilterCount(filters)
  const visited = all.filter((r) => r.status === 'visitado').length

  return (
    <div className="px-5">
      <header className="flex flex-col gap-3.5 pt-6">
        <div className="flex items-center justify-between">
          <Link to="/compartir" className="flex h-11 items-center gap-2 rounded-full border border-line bg-white pr-3 pl-2 text-sm font-bold no-underline">
            {people.length ? (
              <span className="flex">{people.slice(0, 3).map((id, i) => <Avatar key={id} name={nameOf(id)} color={personColor(id)} className={i ? '-ml-2.5' : ''} />)}</span>
            ) : <Users size={20} className="ml-1" />}
            {people.length ? `Con ${nameOf(people[0])}${people.length > 1 ? ` y ${people.length - 1} más` : ''}` : 'Solo tú'}
          </Link>
          <span className="text-[13px] text-muted">{all.length} sitios · {visited} visitados</span>
        </div>
        <h1 className="m-0 font-display text-3xl leading-tight font-semibold">Restaurantes</h1>
        <div className="flex gap-2.5">
          <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[14px] border border-line bg-white px-3.5">
            <Search size={20} className="text-muted" />
            <input aria-label="Buscar" value={filters.q} onChange={(e) => setFilters({ q: e.target.value })} placeholder="Buscar nombre, ciudad, cocina…" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          </label>
          <button type="button" aria-label="Filtros" onClick={() => setSheet(true)} className="relative flex size-12 items-center justify-center rounded-[14px] border border-line bg-white">
            <SlidersHorizontal size={22} />
            {nFilters > 0 && <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-tomato text-[11px] font-bold text-white">{nFilters}</span>}
          </button>
        </div>
        {cities.length > 0 && (
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5">
            <Chip selected={!filters.city} onClick={() => setFilters({ city: null })}>Todas</Chip>
            {cities.map((c) => <Chip key={c} selected={filters.city === c} onClick={() => setFilters({ city: filters.city === c ? null : c })}>{c}</Chip>)}
          </div>
        )}
        <Segmented<StatusFilter> label="Estado" value={filters.status} onChange={(status) => setFilters({ status })} options={[{ value: 'todos', label: 'Todos' }, { value: 'pendiente', label: 'Pendientes' }, { value: 'visitado', label: 'Visitados' }]} />
      </header>

      <div className="mt-4 flex flex-col gap-2.5 pb-4">
        <LocateMissing list={all} ownerId={me} />
        {q.isPending && <Spinner />}
        {q.isError && <div role="alert" className="text-sm text-tomato-dark">No se han podido cargar los restaurantes.</div>}
        {list.map((r) => <RestaurantCard key={r.id} r={r} ownerName={r.owner_id !== me ? nameOf(r.owner_id) : null} />)}
        {q.isSuccess && list.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line px-5 py-10 text-center">
            <p className="m-0 mb-4 text-[15px] text-muted">{all.length === 0 ? 'Todavía no has guardado ningún restaurante.' : 'Ningún restaurante coincide con estos filtros.'}</p>
            {all.length === 0 ? <LinkButton to="/nuevo" className="mx-auto w-fit">Añadir el primero</LinkButton> : <button type="button" onClick={() => setFilters({ q: '', city: null, cuisines: [], price: null, status: 'todos', minScore: 0 })} className="font-bold text-tomato">Borrar filtros</button>}
          </div>
        )}
      </div>
      <FilterSheet open={sheet} onClose={() => setSheet(false)} all={all} count={list.length} />
    </div>
  )
}
