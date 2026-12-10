import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef } from 'react'
import type { Restaurant } from '../data/api'

const STYLE = 'https://tiles.openfreemap.org/styles/positron'
const COLORS = { pendiente: '#B83F24', visitado: '#3F5B3A', descartado: '#9A8F84' } as const

function pinElement(status: Restaurant['status'], selected: boolean, name: string): HTMLButtonElement {
  const el = document.createElement('button')
  el.type = 'button'
  el.setAttribute('aria-label', name)
  el.style.cssText = 'background:none;border:0;padding:0;cursor:pointer;width:32px;height:40px;display:block'
  el.innerHTML = `<svg viewBox="-16 -2 32 40" width="32" height="40" style="display:block;overflow:visible;transform-origin:50% 100%;transition:transform .15s;transform:scale(${selected ? 1.35 : 1})"><path d="M0 36C-9 26-14 20-14 14a14 14 0 0 1 28 0c0 6-5 12-14 22z" fill="${COLORS[status]}" stroke="#fff" stroke-width="2"/><circle cy="14" r="5" fill="#fff"/></svg>`
  return el
}

type Props = {
  items: Restaurant[]
  selectedId?: string | null
  onSelect?: (id: string | null) => void
  interactive?: boolean
  className?: string
  userPos?: { lat: number; lng: number } | null
  /** Padding inferior/superior al encuadrar, para dejar sitio a paneles flotantes. */
  padding?: { top: number; bottom: number }
}

export function MapView({ items, selectedId, onSelect, interactive = true, className, userPos, padding = { top: 90, bottom: 60 } }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const markers = useRef(new Map<string, { marker: maplibregl.Marker; sig: string }>())
  const userMarker = useRef<maplibregl.Marker | null>(null)
  const onSelectRef = useRef(onSelect)
  const fittedKey = useRef('')

  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])

  useEffect(() => {
    if (!box.current) return
    const m = new maplibregl.Map({
      container: box.current,
      style: STYLE,
      center: [-3.7, 40.4],
      zoom: 5,
      interactive,
      attributionControl: { compact: true },
    })
    map.current = m
    m.on('click', () => onSelectRef.current?.(null))
    const ms = markers.current
    return () => {
      ms.clear()
      userMarker.current = null
      m.remove()
      map.current = null
    }
  }, [interactive])

  // Pins
  useEffect(() => {
    const m = map.current
    if (!m) return
    const pts = items.filter((r) => r.lat != null && r.lng != null)
    const ids = new Set(pts.map((r) => r.id))
    for (const [id, v] of markers.current) {
      if (!ids.has(id)) { v.marker.remove(); markers.current.delete(id) }
    }
    for (const r of pts) {
      const sig = `${r.status}|${r.id === selectedId}|${r.lat}|${r.lng}`
      const cur = markers.current.get(r.id)
      if (cur?.sig === sig) continue
      cur?.marker.remove()
      const el = pinElement(r.status, r.id === selectedId, r.name)
      el.addEventListener('click', (e) => { e.stopPropagation(); onSelectRef.current?.(r.id) })
      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([r.lng!, r.lat!]).addTo(m)
      if (r.id === selectedId) el.style.zIndex = '2'
      markers.current.set(r.id, { marker, sig })
    }
    // Encuadre automático cuando cambia el conjunto de pins (no al seleccionar).
    const key = [...ids].sort().join(',')
    if (key && key !== fittedKey.current) {
      fittedKey.current = key
      if (pts.length === 1) m.jumpTo({ center: [pts[0].lng!, pts[0].lat!], zoom: 15 })
      else {
        const b = new maplibregl.LngLatBounds()
        pts.forEach((r) => b.extend([r.lng!, r.lat!]))
        m.fitBounds(b, { padding: { top: padding.top, bottom: padding.bottom, left: 40, right: 40 }, maxZoom: 15, duration: 0 })
      }
    }
  }, [items, selectedId, padding.top, padding.bottom])

  // Centrar en el pin seleccionado
  useEffect(() => {
    const m = map.current
    const r = items.find((x) => x.id === selectedId)
    if (m && r?.lat != null && r.lng != null && interactive) m.easeTo({ center: [r.lng, r.lat], duration: 350 })
  }, [selectedId, items, interactive])

  // Mi ubicación
  useEffect(() => {
    const m = map.current
    if (!m || !userPos) return
    if (!userMarker.current) {
      const dot = document.createElement('div')
      dot.setAttribute('aria-label', 'Tu ubicación')
      dot.style.cssText = 'width:16px;height:16px;border-radius:50%;background:#2F6FDB;border:3px solid #fff;box-shadow:0 0 0 6px rgba(47,111,219,.25)'
      userMarker.current = new maplibregl.Marker({ element: dot }).setLngLat([userPos.lng, userPos.lat]).addTo(m)
    } else userMarker.current.setLngLat([userPos.lng, userPos.lat])
    m.flyTo({ center: [userPos.lng, userPos.lat], zoom: Math.max(m.getZoom(), 14) })
  }, [userPos])

  // MapLibre le impone `position: relative` a su contenedor (su CSS no está en una capa y gana a las clases
  // de Tailwind), así que el mapa vive en un hijo que rellena al padre, que es quien recibe el tamaño.
  return (
    <div className={className} role="application" aria-label="Mapa de restaurantes">
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
    </div>
  )
}
