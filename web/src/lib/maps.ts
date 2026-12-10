import { supabase } from './supabase'

export type MapsInfo = { url: string; name: string | null; lat: number | null; lng: number | null }

const SHORT_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl'])

export function isMapsLink(raw: string): boolean {
  try {
    const u = new URL(raw.trim())
    const h = u.hostname.toLowerCase()
    return (
      SHORT_HOSTS.has(h) ||
      /^maps\.google\.[a-z.]+$/.test(h) ||
      (/^(www\.)?google\.[a-z.]+$/.test(h) && u.pathname.startsWith('/maps'))
    )
  } catch {
    return false
  }
}

/** Extrae nombre y coordenadas de un enlace largo de Google Maps. */
export function parseMapsUrl(raw: string): Omit<MapsInfo, 'url'> {
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    return { name: null, lat: null, lng: null }
  }
  let full = u.href
  try {
    full = decodeURIComponent(u.href)
  } catch {
    /* URL con % mal formado: usamos la original */
  }
  let name: string | null = null
  const place = u.pathname.match(/\/maps\/place\/([^/@]+)/)
  if (place) {
    try {
      name = decodeURIComponent(place[1]).replace(/\+/g, ' ').trim() || null
    } catch {
      name = place[1].replace(/\+/g, ' ')
    }
  }
  let lat: number | null = null
  let lng: number | null = null
  const m =
    full.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) ??
    full.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ??
    full.match(/[?&](?:q|ll|query|destination)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
  if (m) {
    lat = Number(m[1])
    lng = Number(m[2])
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) lat = lng = null
  }
  if (!name) {
    const q = u.searchParams.get('q') ?? u.searchParams.get('query')
    if (q && !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(q)) name = q.trim() || null
  }
  return { name, lat, lng }
}

/** Resuelve un enlace de Maps (los cortos pasan por la Edge Function). */
export async function resolveMapsLink(raw: string): Promise<MapsInfo> {
  const link = raw.trim()
  if (!isMapsLink(link)) throw new Error('Ese enlace no parece de Google Maps.')
  const host = new URL(link).hostname.toLowerCase()
  if (!SHORT_HOSTS.has(host)) return { url: link, ...parseMapsUrl(link) }

  const { data, error } = await supabase.functions.invoke<MapsInfo>('mesa-resolve-maps', { body: { url: link } })
  if (error || !data) throw new Error('No he podido abrir el enlace. Prueba a pegar el enlace largo.')
  return data
}

export type Place = { lat: number; lng: number; city: string | null; country: string | null; address: string | null }

type NominatimAddress = Record<string, string | undefined>
const cityOf = (a: NominatimAddress | undefined) =>
  a?.city ?? a?.town ?? a?.village ?? a?.municipality ?? a?.county ?? null

/** Busca coordenadas por texto (Nominatim/OpenStreetMap, uso ligero). */
export async function geocode(query: string): Promise<Place | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&accept-language=es&q=${encodeURIComponent(query)}`
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const [hit] = (await res.json()) as { lat: string; lon: string; display_name: string; address?: NominatimAddress }[]
    if (!hit) return null
    return {
      lat: Number(hit.lat),
      lng: Number(hit.lon),
      city: cityOf(hit.address),
      country: hit.address?.country ?? null,
      address: hit.display_name,
    }
  } catch {
    return null
  }
}

// ---- Búsqueda de un sitio DENTRO de una ciudad ----
// Sin acotar, Nominatim devuelve cualquier "Pirata" o "Victoria" de Galicia (o una tienda de ropa).
type Box = { south: number; north: number; west: number; east: number }
const cityBoxes = new Map<string, Box | null>()
const PLACE_CLASSES = new Set(['amenity', 'tourism', 'leisure', 'craft', 'natural'])
const FOOD_SHOPS = new Set(['bakery', 'pastry', 'coffee', 'deli', 'confectionery', 'ice_cream', 'convenience', 'alcohol', 'wine'])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function cityBox(city: string): Promise<Box | null> {
  const key = city.trim().toLowerCase()
  if (cityBoxes.has(key)) return cityBoxes.get(key) ?? null
  let box: Box | null = null
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=es&q=${encodeURIComponent(city)}`)
    if (res.ok) {
      const [hit] = (await res.json()) as { boundingbox?: string[] }[]
      if (hit?.boundingbox) {
        const [south, north, west, east] = hit.boundingbox.map(Number)
        const pad = 0.02 // ~2 km: incluye el área metropolitana cercana
        box = { south: south - pad, north: north + pad, west: west - pad, east: east + pad }
      }
    }
  } catch { /* sin caja: no se podrá acotar */ }
  cityBoxes.set(key, box)
  await sleep(1100) // Nominatim: máx. 1 petición por segundo
  return box
}

/**
 * Busca un restaurante por nombre acotado a la ciudad y solo acepta locales (bares, restaurantes,
 * cafés, pastelerías…), no tiendas, despachos ni pueblos con el mismo nombre. Si no hay caja de la ciudad, no busca.
 */
export async function geocodeInCity(name: string, city: string): Promise<Place | null> {
  const box = await cityBox(city)
  if (!box) return null
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&accept-language=es&bounded=1&viewbox=${box.west},${box.north},${box.east},${box.south}&q=${encodeURIComponent(name)}`
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const hits = (await res.json()) as { lat: string; lon: string; display_name: string; class?: string; category?: string; type: string; address?: NominatimAddress }[]
    const hit = hits.find((h) => {
      const cls = h.category ?? h.class ?? ''
      return PLACE_CLASSES.has(cls) || (cls === 'shop' && FOOD_SHOPS.has(h.type))
    })
    if (!hit) return null
    return { lat: Number(hit.lat), lng: Number(hit.lon), city: cityOf(hit.address), country: hit.address?.country ?? null, address: hit.display_name }
  } catch {
    return null
  }
}

/** Ciudad y dirección a partir de coordenadas. */
export async function reverseGeocode(lat: number, lng: number): Promise<Omit<Place, 'lat' | 'lng'> | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=es&lat=${lat}&lon=${lng}`
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const hit = (await res.json()) as { display_name?: string; address?: NominatimAddress }
    return { city: cityOf(hit.address), country: hit.address?.country ?? null, address: hit.display_name ?? null }
  } catch {
    return null
  }
}
