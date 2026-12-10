/** Minúsculas y sin tildes: igual que la columna `search` de la base de datos. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export const priceLabel = (p: number | null | undefined) => (p ? '€'.repeat(p) : '')

export const formatScore = (n: number | null | undefined) =>
  n == null ? '–' : n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function formatDate(iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return ''
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso)
  return d.toLocaleDateString('es-ES', opts ?? { day: 'numeric', month: 'short', year: 'numeric' })
}

export const today = () => new Date().toISOString().slice(0, 10)

const TILES: [bg: string, fg: string][] = [
  ['#F6E2DA', '#8F2F19'],
  ['#E3EAD9', '#3F5B3A'],
  ['#E4E8F2', '#2F4172'],
  ['#F7EBC9', '#6E4800'],
  ['#EADFF0', '#5A3A78'],
  ['#DCEBE9', '#245A55'],
]

/** Color estable por tipo de comida (o por nombre si no hay). */
export function tileColors(key: string | null | undefined): { bg: string; fg: string } {
  const s = key || '?'
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  const [bg, fg] = TILES[h % TILES.length]
  return { bg, fg }
}

export const initial = (name: string | null | undefined) => (name?.trim()[0] ?? '?').toUpperCase()

export function mapsLink(r: { maps_url: string | null; lat: number | null; lng: number | null; name: string; city: string | null }): string {
  if (r.maps_url) return r.maps_url
  const q = r.lat != null && r.lng != null ? `${r.lat},${r.lng}` : [r.name, r.city].filter(Boolean).join(' ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

export function csvEscape(v: unknown): string {
  const s = v == null ? '' : String(v)
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
