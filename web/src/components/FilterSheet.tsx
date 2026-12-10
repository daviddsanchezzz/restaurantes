import { X } from 'lucide-react'
import { useEffect } from 'react'
import type { Restaurant } from '../data/api'
import { distinct, EMPTY_FILTERS, useFilters, type StatusFilter } from '../lib/filters'
import { Button, Chip, Segmented, SectionLabel } from './ui'

export function FilterSheet({ open, onClose, all, count }: { open: boolean; onClose: () => void; all: Restaurant[]; count: number }) {
  const { filters, setFilters, reset } = useFilters()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null

  const cities = distinct(all, (r) => r.city)
  const cuisines = distinct(all, (r) => r.cuisine)
  const toggleCuisine = (c: string) =>
    setFilters({ cuisines: filters.cuisines.includes(c) ? filters.cuisines.filter((x) => x !== c) : [...filters.cuisines, c] })

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Cerrar filtros" onClick={onClose} className="absolute inset-0 bg-ink/50" />
      <div role="dialog" aria-modal="true" aria-label="Filtros" className="absolute inset-x-0 bottom-0 mx-auto max-h-[88dvh] max-w-xl overflow-y-auto rounded-t-[28px] bg-paper px-5 pt-3 pb-[max(calc(env(safe-area-inset-bottom)+6rem),6rem)]">
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#D5C9B8]" />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="m-0 font-display text-2xl font-semibold">Filtros</h2>
          <div className="flex items-center gap-1">
            <button type="button" onClick={reset} className="flex min-h-11 items-center px-2 text-sm font-bold text-tomato">Borrar todo</button>
            <button type="button" aria-label="Cerrar" onClick={onClose} className="flex size-11 items-center justify-center"><X size={22} /></button>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <SectionLabel>Estado</SectionLabel>
            <Segmented<StatusFilter> label="Estado" value={filters.status} onChange={(status) => setFilters({ status })} options={[{ value: 'todos', label: 'Todos' }, { value: 'pendiente', label: 'Pendientes' }, { value: 'visitado', label: 'Visitados' }, { value: 'descartado', label: 'Descartados' }]} />
          </div>
          {cities.length > 0 && (
            <div>
              <SectionLabel>Ciudad</SectionLabel>
              <div className="flex flex-wrap gap-2">
                <Chip selected={!filters.city} onClick={() => setFilters({ city: null })}>Todas</Chip>
                {cities.map((c) => <Chip key={c} selected={filters.city === c} onClick={() => setFilters({ city: filters.city === c ? null : c })}>{c}</Chip>)}
              </div>
            </div>
          )}
          {cuisines.length > 0 && (
            <div>
              <SectionLabel>Tipo de comida</SectionLabel>
              <div className="flex flex-wrap gap-2">{cuisines.map((c) => <Chip key={c} selected={filters.cuisines.includes(c)} onClick={() => toggleCuisine(c)}>{c}</Chip>)}</div>
            </div>
          )}
          <div>
            <SectionLabel>Precio</SectionLabel>
            <Segmented<number> label="Precio" value={filters.price ?? 0} onChange={(p) => setFilters({ price: p || null })} options={[{ value: 0, label: 'Todos' }, { value: 1, label: '€' }, { value: 2, label: '€€' }, { value: 3, label: '€€€' }, { value: 4, label: '€€€€' }]} />
          </div>
          <div>
            <SectionLabel>Nota mínima</SectionLabel>
            <div className="flex gap-2">
              {[{ v: 0, l: 'Cualquiera' }, { v: 4, l: '4+' }, { v: 4.5, l: '4,5+' }].map((o) => <Chip key={o.v} selected={filters.minScore === o.v} onClick={() => setFilters({ minScore: o.v })}>{o.l}</Chip>)}
            </div>
          </div>
        </div>
        <div className="fixed inset-x-0 bottom-0 mx-auto max-w-xl bg-paper px-5 pt-3 pb-5">
          <Button className="w-full" onClick={onClose}>{count === 1 ? 'Ver 1 restaurante' : `Ver ${count} restaurantes`}</Button>
        </div>
      </div>
    </div>
  )
}

export { EMPTY_FILTERS }
