import type { PostgrestError } from '@supabase/supabase-js'
import type { OverviewRow, PhotoRow, ProfileRow, RatingRow, RestaurantRow, ShareRow, VisitRow, InviteRow } from '../lib/database'
import { csvEscape } from '../lib/format'
import { PHOTO_BUCKET, supabase } from '../lib/supabase'

export type Restaurant = OverviewRow
export type VisitFull = VisitRow & { ratings: RatingRow[]; visit_photos: PhotoRow[] }
export type RestaurantInput = Partial<
  Pick<RestaurantRow, 'name' | 'city' | 'country' | 'address' | 'lat' | 'lng' | 'maps_url' | 'cuisine' | 'tags' | 'price' | 'notes' | 'source' | 'status'>
> & { owner_id?: string }

export function errMsg(e: unknown): string {
  const m = e instanceof Error ? e.message : ((e as PostgrestError | undefined)?.message ?? String(e))
  if (/invalid_or_expired_invite/.test(m)) return 'La invitación no existe o ha caducado.'
  if (/own_invite/.test(m)) return 'No puedes aceptar tu propia invitación.'
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.'
  if (/User already registered/i.test(m)) return 'Ya existe una cuenta con ese correo.'
  if (/Email not confirmed/i.test(m)) return 'Confirma tu correo antes de entrar.'
  if (/row-level security/i.test(m)) return 'No tienes permiso para hacer eso.'
  if (/Password should be|weak/i.test(m)) return 'La contraseña es demasiado débil (mínimo 8 caracteres).'
  if (/rate limit/i.test(m)) return 'Demasiados intentos. Espera un momento.'
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sin conexión con el servidor.'
  return m
}

function ok<T>(res: { data: T | null; error: PostgrestError | null }): T {
  if (res.error) throw res.error
  return res.data as T
}

// ---------- lectura ----------
export async function fetchRestaurants(): Promise<Restaurant[]> {
  const res = await supabase.from('restaurants_overview').select('*').order('created_at', { ascending: false }).limit(1000)
  return ok(res) as Restaurant[]
}

export async function fetchRestaurant(id: string): Promise<Restaurant | null> {
  const res = await supabase.from('restaurants_overview').select('*').eq('id', id).maybeSingle()
  return ok(res) as Restaurant | null
}

export async function fetchVisits(restaurantId: string): Promise<VisitFull[]> {
  const res = await supabase
    .from('visits')
    .select('*, ratings(*), visit_photos(*)')
    .eq('restaurant_id', restaurantId)
    .order('visited_on', { ascending: false })
    .order('created_at', { ascending: false })
  return ok(res) as unknown as VisitFull[]
}

export async function fetchProfiles(): Promise<ProfileRow[]> {
  return ok(await supabase.from('profiles').select('*')) as ProfileRow[]
}

export async function fetchShares(): Promise<ShareRow[]> {
  return ok(await supabase.from('shares').select('*')) as ShareRow[]
}

export async function fetchInvites(): Promise<InviteRow[]> {
  return ok(await supabase.from('invites').select('*').is('used_by', null).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false })) as InviteRow[]
}

// ---------- restaurantes ----------
export async function saveRestaurant(input: RestaurantInput, id?: string): Promise<string> {
  if (id) {
    const { owner_id: _ignored, ...rest } = input
    ok(await supabase.from('restaurants').update(rest).eq('id', id))
    return id
  }
  const { data: u } = await supabase.auth.getUser()
  const res = await supabase
    .from('restaurants')
    .insert({ ...input, name: input.name ?? '', created_by: u.user?.id })
    .select('id')
    .single()
  return ok(res).id
}

export async function setStatus(id: string, status: RestaurantRow['status']) {
  ok(await supabase.from('restaurants').update({ status }).eq('id', id))
}

export async function deleteRestaurant(id: string) {
  ok(await supabase.from('restaurants').delete().eq('id', id))
}

export async function importRestaurants(items: { name: string; city: string | null; maps_url: string | null; notes?: string | null }[]): Promise<number> {
  let total = 0
  for (let i = 0; i < items.length; i += 400) {
    const chunk = items.slice(i, i + 400).map((x) => ({ ...x, source: 'apple-notes' }))
    total += ok(await supabase.rpc('import_restaurants', { p_items: chunk }))
  }
  return total
}

// ---------- visitas y valoraciones ----------
export type RatingInput = { score: number; food: number | null; ambience: number | null; price_value: number | null }

async function compressImage(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto.'))), 'image/jpeg', quality),
  )
}

export async function saveVisit(a: {
  userId: string
  restaurant: Restaurant
  visitId?: string
  visited_on: string
  comment: string
  dishes: string[]
  rating: RatingInput
  files: File[]
}): Promise<string> {
  let visitId = a.visitId
  if (!visitId) {
    const res = await supabase
      .from('visits')
      .insert({ restaurant_id: a.restaurant.id, visited_on: a.visited_on, comment: a.comment.trim() || null, dishes: a.dishes, created_by: a.userId })
      .select('id')
      .single()
    visitId = ok(res).id
  }
  ok(await supabase.from('ratings').upsert({ visit_id: visitId, user_id: a.userId, ...a.rating }, { onConflict: 'visit_id,user_id' }))

  for (const file of a.files) {
    const blob = await compressImage(file)
    const path = `${a.restaurant.owner_id}/${a.restaurant.id}/${crypto.randomUUID()}.jpg`
    const up = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
    if (up.error) throw up.error
    ok(await supabase.from('visit_photos').insert({ visit_id: visitId, path, created_by: a.userId }))
  }
  return visitId
}

export async function signedPhotoUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {}
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600)
  if (error) throw error
  const out: Record<string, string> = {}
  for (const d of data) if (d.path && d.signedUrl) out[d.path] = d.signedUrl
  return out
}

// ---------- compartir ----------
export async function createInvite(role: 'editor' | 'viewer', reciprocal: boolean): Promise<string> {
  return ok(await supabase.rpc('create_invite', { p_role: role, p_reciprocal: reciprocal }))
}

export async function acceptInvite(code: string): Promise<string> {
  return ok(await supabase.rpc('accept_invite', { p_code: code }))
}

export async function invitePreview(code: string) {
  const rows = ok(await supabase.rpc('invite_preview', { p_code: code }))
  return rows[0] ?? null
}

export async function deleteInvite(code: string) {
  ok(await supabase.from('invites').delete().eq('code', code))
}

export async function setShareRole(owner: string, member: string, role: 'editor' | 'viewer') {
  ok(await supabase.from('shares').update({ role }).eq('owner_id', owner).eq('member_id', member))
}

export async function removeShare(owner: string, member: string) {
  ok(await supabase.from('shares').delete().eq('owner_id', owner).eq('member_id', member))
}

// ---------- cuenta ----------
export async function updateDisplayName(userId: string, name: string) {
  ok(await supabase.from('profiles').upsert({ id: userId, display_name: name.trim() }))
}

export async function deleteAccount(userId: string) {
  // Las fotos viven en Storage: se borran antes por su API.
  const paths: string[] = []
  const walk = async (prefix: string) => {
    const { data } = await supabase.storage.from(PHOTO_BUCKET).list(prefix, { limit: 1000 })
    for (const f of data ?? []) {
      if (f.id) paths.push(`${prefix}/${f.name}`)
      else await walk(`${prefix}/${f.name}`)
    }
  }
  await walk(userId)
  for (let i = 0; i < paths.length; i += 100) await supabase.storage.from(PHOTO_BUCKET).remove(paths.slice(i, i + 100))
  ok(await supabase.rpc('delete_account'))
  await supabase.auth.signOut()
}

export function restaurantsToCsv(list: Restaurant[]): string {
  const head = ['nombre', 'ciudad', 'pais', 'direccion', 'cocina', 'precio', 'estado', 'nota_media', 'visitas', 'lat', 'lng', 'maps', 'notas']
  const rows = list.map((r) => [r.name, r.city, r.country, r.address, r.cuisine, r.price, r.status, r.avg_score, r.visits_count, r.lat, r.lng, r.maps_url, r.notes])
  return [head, ...rows].map((row) => row.map(csvEscape).join(';')).join('\n')
}
