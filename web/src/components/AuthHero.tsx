import { MapPin } from 'lucide-react'

const pin = (x: number, y: number, c: string, s = 1) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0C-9-10-14-16-14-22a14 14 0 0 1 28 0c0 6-5 12-14 22z" fill={c} stroke="#fff" strokeWidth="2" />
    <circle cy="-22" r="5" fill="#fff" />
  </g>
)

/** Ilustración de mapa para las pantallas de acceso. */
export function AuthHero() {
  return (
    <div className="relative h-56 overflow-hidden rounded-b-[28px]">
      <svg viewBox="0 262 390 230" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden="true">
        <rect y="200" width="390" height="400" fill="#EFE8DA" />
        <ellipse cx="305" cy="300" rx="75" ry="40" fill="#DCE5CC" />
        <path d="M-10 460C100 430 180 490 262 455S380 400 410 420" fill="none" stroke="#C9DCE4" strokeWidth="34" strokeLinecap="round" />
        {['M0 300L390 260', 'M0 470L390 505', 'M60 200L110 560', 'M200 200L170 560', 'M325 200L352 560'].map((d) => <path key={d} d={d} stroke="#fff" strokeWidth="6" fill="none" />)}
        {['M0 400C130 380 260 420 390 380', 'M240 200C252 300 222 450 262 560'].map((d) => (
          <g key={d}><path d={d} stroke="#E3D8C6" strokeWidth="15" fill="none" /><path d={d} stroke="#fff" strokeWidth="11" fill="none" /></g>
        ))}
        {pin(300, 300, '#B83F24')}{pin(250, 470, '#B83F24')}{pin(160, 330, '#3F5B3A')}{pin(90, 440, '#B83F24')}
        <circle cx="195" cy="380" r="26" fill="#B83F24" fillOpacity=".18" />
        {pin(195, 380, '#B83F24', 1.35)}
      </svg>
      <div className="absolute top-5 left-5 flex items-center gap-2 rounded-full bg-white py-2 pr-4 pl-3 font-display text-xl font-semibold shadow-[0_2px_10px_rgba(35,26,20,.16)]">
        <MapPin size={22} className="text-tomato" strokeWidth={2.2} />Mesa
      </div>
    </div>
  )
}
