import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Restaurant } from '../data/api'
import { normalize } from './format'

export type StatusFilter = 'todos' | 'pendiente' | 'visitado' | 'descartado'
export type Filters = { q: string; city: string | null; cuisines: string[]; price: number | null; status: StatusFilter; minScore: number }

export const EMPTY_FILTERS: Filters = { q: '', city: null, cuisines: [], price: null, status: 'todos', minScore: 0 }

export function applyFilters(list: Restaurant[], f: Filters): Restaurant[] {
  const q = normalize(f.q)
  return list.filter((r) => {
    if (f.status === 'todos' ? r.status === 'descartado' : r.status !== f.status) return false
    if (f.city && r.city !== f.city) return false
    if (f.cuisines.length && !(r.cuisine && f.cuisines.includes(r.cuisine))) return false
    if (f.price && r.price !== f.price) return false
    if (f.minScore && (r.avg_score ?? 0) < f.minScore) return false
    if (q && !r.search.includes(q)) return false
    return true
  })
}

export function activeFilterCount(f: Filters): number {
  return (f.city ? 1 : 0) + f.cuisines.length + (f.price ? 1 : 0) + (f.minScore ? 1 : 0) + (f.status !== 'todos' ? 1 : 0)
}

type Ctx = { filters: Filters; setFilters: (p: Partial<Filters>) => void; reset: () => void }
const FiltersContext = createContext<Ctx | null>(null)

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setAll] = useState<Filters>(EMPTY_FILTERS)
  const value = useMemo<Ctx>(
    () => ({ filters, setFilters: (p) => setAll((cur) => ({ ...cur, ...p })), reset: () => setAll(EMPTY_FILTERS) }),
    [filters],
  )
  return <FiltersContext value={value}>{children}</FiltersContext>
}

export function useFilters(): Ctx {
  const c = useContext(FiltersContext)
  if (!c) throw new Error('useFilters fuera de FiltersProvider')
  return c
}

export function distinct(list: Restaurant[], pick: (r: Restaurant) => string | null): string[] {
  const counts = new Map<string, number>()
  for (const r of list) {
    const v = pick(r)
    if (v) counts.set(v, (counts.get(v) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).map(([v]) => v)
}
