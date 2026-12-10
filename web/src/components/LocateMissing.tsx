import { MapPinned } from 'lucide-react'
import { useRef, useState } from 'react'
import { saveRestaurant, type Restaurant } from '../data/api'
import { useAppMutation, useCanEdit } from '../data/hooks'
import { geocodeInCity } from '../lib/maps'
import { Button } from './ui'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Busca coordenadas de los restaurantes que no tienen (p. ej. tras importar notas).
 * Nominatim pide como máximo 1 petición por segundo, así que va uno a uno con pausa.
 */
export function LocateMissing({ list, ownerId }: { list: Restaurant[]; ownerId: string }) {
  const todo = list.filter((r) => r.lat == null && r.city && r.owner_id === ownerId)
  const canEdit = useCanEdit(ownerId)
  const [state, setState] = useState<{ done: number; total: number; found: number } | null>(null)
  const [running, setRunning] = useState(false)
  const stop = useRef(false)
  const save = useAppMutation(async ({ id, lat, lng, address }: { id: string; lat: number; lng: number; address: string | null }) => saveRestaurant({ lat, lng, address }, id))

  if (!canEdit || (todo.length === 0 && !state)) return null

  async function run() {
    stop.current = false
    setRunning(true)
    const queue = [...todo]
    let found = 0
    setState({ done: 0, total: queue.length, found })
    for (let i = 0; i < queue.length && !stop.current; i++) {
      const r = queue[i]
      const place = await geocodeInCity(r.name, r.city!)
      if (place) {
        await save.mutateAsync({ id: r.id, lat: place.lat, lng: place.lng, address: r.address ?? place.address })
        found++
      }
      setState({ done: i + 1, total: queue.length, found })
      await sleep(1100)
    }
    setRunning(false)
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5">
      <MapPinned size={24} className="shrink-0 text-tomato" />
      <div className="min-w-0 flex-1 text-sm">
        {state ? (
          <><b>{state.found}</b> ubicados de {state.done} buscados{state.done < state.total ? ` (faltan ${state.total - state.done})` : ''}</>
        ) : (
          <><b>{todo.length}</b> {todo.length === 1 ? 'restaurante no tiene' : 'restaurantes no tienen'} ubicación en el mapa</>
        )}
      </div>
      {running ? (
        <Button variant="secondary" className="h-11 px-4 text-sm" onClick={() => { stop.current = true }}>Parar</Button>
      ) : todo.length > 0 ? (
        <Button className="h-11 px-4 text-sm" onClick={run}>Ubicar</Button>
      ) : null}
    </div>
  )
}
