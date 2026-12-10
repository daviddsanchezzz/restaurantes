// Tipos del esquema `mesa` (generados con Supabase y condensados).
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Table<Row, Required extends keyof Row = never, Rel extends unknown[] = []> = {
  Row: Row
  Insert: Partial<Row> & Pick<Row, Required>
  Update: Partial<Row>
  Relationships: Rel
}

export type ProfileRow = { id: string; display_name: string; avatar_url: string | null; created_at: string }

export type RestaurantRow = {
  id: string
  owner_id: string
  created_by: string | null
  name: string
  city: string | null
  country: string | null
  address: string | null
  lat: number | null
  lng: number | null
  maps_url: string | null
  website: string | null
  phone: string | null
  cuisine: string | null
  tags: string[]
  price: number | null
  notes: string | null
  source: string | null
  status: 'pendiente' | 'visitado' | 'descartado'
  search: string
  created_at: string
  updated_at: string
}

export type VisitRow = {
  id: string
  restaurant_id: string
  visited_on: string
  comment: string | null
  dishes: string[]
  created_by: string | null
  created_at: string
}

export type RatingRow = {
  id: string
  visit_id: string
  user_id: string
  score: number
  food: number | null
  ambience: number | null
  price_value: number | null
  created_at: string
}

export type PhotoRow = { id: string; visit_id: string; path: string; created_by: string | null; created_at: string }
export type ShareRow = { owner_id: string; member_id: string; role: 'editor' | 'viewer'; created_at: string }
export type InviteRow = {
  code: string
  owner_id: string
  role: 'editor' | 'viewer'
  reciprocal: boolean
  expires_at: string
  used_by: string | null
  used_at: string | null
  created_at: string
}

export type OverviewRow = RestaurantRow & { avg_score: number | null; visits_count: number; last_visit: string | null }

export type Database = {
  __InternalSupabase: { PostgrestVersion: '14.5' }
  mesa: {
    Tables: {
      profiles: Table<ProfileRow, 'id'>
      restaurants: Table<RestaurantRow, 'name'>
      visits: Table<VisitRow, 'restaurant_id', [
        { foreignKeyName: 'visits_restaurant_id_fkey'; columns: ['restaurant_id']; isOneToOne: false; referencedRelation: 'restaurants'; referencedColumns: ['id'] },
      ]>
      ratings: Table<RatingRow, 'visit_id' | 'score', [
        { foreignKeyName: 'ratings_visit_id_fkey'; columns: ['visit_id']; isOneToOne: false; referencedRelation: 'visits'; referencedColumns: ['id'] },
      ]>
      visit_photos: Table<PhotoRow, 'visit_id' | 'path', [
        { foreignKeyName: 'visit_photos_visit_id_fkey'; columns: ['visit_id']; isOneToOne: false; referencedRelation: 'visits'; referencedColumns: ['id'] },
      ]>
      shares: Table<ShareRow, 'owner_id' | 'member_id' | 'role'>
      invites: Table<InviteRow, 'code' | 'role'>
    }
    Views: {
      restaurants_overview: { Row: OverviewRow; Relationships: [] }
    }
    Functions: {
      accept_invite: { Args: { p_code: string }; Returns: string }
      create_invite: { Args: { p_reciprocal?: boolean; p_role?: string }; Returns: string }
      delete_account: { Args: Record<PropertyKey, never>; Returns: undefined }
      import_restaurants: { Args: { p_items: Json }; Returns: number }
      invite_preview: {
        Args: { p_code: string }
        Returns: { owner_name: string; role: string; restaurants: number; reciprocal: boolean }[]
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
