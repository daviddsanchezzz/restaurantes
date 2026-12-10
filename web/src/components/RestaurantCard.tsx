import { Link } from 'react-router-dom'
import type { Restaurant } from '../data/api'
import { priceLabel } from '../lib/format'
import { Avatar, personColor, ScoreBadge, Tile } from './ui'

export function RestaurantCard({ r, ownerName }: { r: Restaurant; ownerName?: string | null }) {
  const meta = [r.cuisine, r.city, priceLabel(r.price)].filter(Boolean).join(' · ')
  return (
    <Link to={`/r/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 no-underline">
      <Tile name={r.name} cuisine={r.cuisine} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-bold">{r.name}</div>
        <div className="truncate text-[13px] text-muted">{meta || 'Sin datos todavía'}</div>
        {ownerName && <div className="mt-0.5 flex items-center gap-1 text-xs text-muted"><Avatar name={ownerName} color={personColor(r.owner_id)} size={16} className="border-0" />de {ownerName}</div>}
      </div>
      {r.status === 'visitado' ? <ScoreBadge score={r.avg_score} /> : r.status === 'descartado' ? <span className="text-xs font-bold text-muted">Descartado</span> : <ScoreBadge score={null} />}
    </Link>
  )
}
