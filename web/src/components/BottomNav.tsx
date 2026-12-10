import { Compass, List, Map as MapIcon, Plus, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { cx } from './ui'

function Item({ to, label, icon, end }: { to: string; label: string; icon: ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => cx('flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs no-underline', isActive ? 'font-bold text-tomato' : 'font-medium text-muted')}>
      {icon}
      <span>{label}</span>
    </NavLink>
  )
}

export function BottomNav() {
  return (
    <nav aria-label="Principal" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white">
      <div className="mx-auto grid max-w-xl grid-cols-5 items-center px-2 pb-2">
        <Item to="/lista" label="Lista" icon={<List size={24} />} />
        <Item to="/donde" label="¿Dónde?" icon={<Compass size={24} />} />
        <NavLink to="/" end aria-label="Mapa" className={({ isActive }) => cx('mx-auto -mt-6 flex size-[60px] items-center justify-center rounded-full border-4 border-white bg-tomato text-white shadow-[0_4px_12px_rgba(184,63,36,.35)]', isActive && 'ring-4 ring-tomato-soft')}>
          <MapIcon size={28} />
        </NavLink>
        <Item to="/compartir" label="Compartir" icon={<Users size={24} />} />
        <Item to="/nuevo" label="Añadir" icon={<Plus size={24} />} />
      </div>
    </nav>
  )
}
