import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useAuth } from '../auth/AuthProvider'
import {
  fetchInvites, fetchProfiles, fetchRestaurant, fetchRestaurants, fetchShares, fetchVisits, signedPhotoUrls,
  type Restaurant,
} from './api'

export const qk = {
  restaurants: ['restaurants'] as const,
  restaurant: (id: string) => ['restaurant', id] as const,
  visits: (id: string) => ['visits', id] as const,
  profiles: ['profiles'] as const,
  shares: ['shares'] as const,
  invites: ['invites'] as const,
}

export const useRestaurants = () => useQuery({ queryKey: qk.restaurants, queryFn: fetchRestaurants })
export const useRestaurant = (id: string | undefined) =>
  useQuery({ queryKey: qk.restaurant(id ?? ''), queryFn: () => fetchRestaurant(id!), enabled: !!id })
export const useVisits = (id: string | undefined) =>
  useQuery({ queryKey: qk.visits(id ?? ''), queryFn: () => fetchVisits(id!), enabled: !!id })
export const useShares = () => useQuery({ queryKey: qk.shares, queryFn: fetchShares })
export const useInvites = () => useQuery({ queryKey: qk.invites, queryFn: fetchInvites })

export function useProfileMap() {
  const q = useQuery({ queryKey: qk.profiles, queryFn: fetchProfiles })
  const map = useMemo(() => new Map((q.data ?? []).map((p) => [p.id, p])), [q.data])
  return { map, nameOf: (id: string | null | undefined, fallback = 'Alguien') => (id ? map.get(id)?.display_name || fallback : fallback) }
}

/** ¿Puedo editar la colección de este propietario? (propia o compartida como editor). */
export function useCanEdit(ownerId: string | undefined): boolean {
  const { user } = useAuth()
  const shares = useShares()
  if (!ownerId || !user) return false
  if (ownerId === user.id) return true
  return !!shares.data?.some((s) => s.owner_id === ownerId && s.member_id === user.id && s.role === 'editor')
}

/** Colecciones donde puedo añadir restaurantes: la mía y las que me comparten como editor. */
export function useWritableOwners(): string[] {
  const { user } = useAuth()
  const shares = useShares()
  if (!user) return []
  return [user.id, ...(shares.data ?? []).filter((s) => s.member_id === user.id && s.role === 'editor').map((s) => s.owner_id)]
}

export function usePhotoUrls(paths: string[]) {
  const key = paths.join('|')
  return useQuery({ queryKey: ['photos', key], queryFn: () => signedPhotoUrls(paths), enabled: paths.length > 0, staleTime: 50 * 60 * 1000 })
}

/** Invalida lo que cambia al tocar restaurantes, visitas o notas. */
export function useInvalidateAll() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries()
}

export function useAppMutation<TArgs, TRes>(fn: (a: TArgs) => Promise<TRes>, opts?: { onSuccess?: (r: TRes, a: TArgs) => void }) {
  const invalidate = useInvalidateAll()
  return useMutation({
    mutationFn: fn,
    onSuccess: async (r, a) => {
      await invalidate()
      opts?.onSuccess?.(r, a)
    },
  })
}

export type { Restaurant }
