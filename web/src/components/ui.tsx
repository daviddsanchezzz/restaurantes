import { ArrowLeft, Check, Star } from 'lucide-react'
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Link, useNavigate, type LinkProps } from 'react-router-dom'
import { initial, tileColors } from '../lib/format'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ---------- botones ----------
const BTN = 'inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] px-5 text-base font-bold transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none'
const VARIANT = {
  primary: 'bg-tomato text-white',
  secondary: 'border border-line bg-white text-ink',
  dark: 'bg-ink text-paper',
  olive: 'bg-olive text-white',
  danger: 'border border-line bg-white text-tomato',
} as const
type Variant = keyof typeof VARIANT

export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" {...p} className={cx(BTN, VARIANT[variant], className)} />
}

export function LinkButton({ variant = 'primary', className, ...p }: LinkProps & { variant?: Variant }) {
  return <Link {...p} className={cx(BTN, VARIANT[variant], className)} />
}

export function IconButton({ label, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} {...p} className={cx('flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink', className)}>
      {children}
    </button>
  )
}

export function BackButton({ to }: { to?: string }) {
  const nav = useNavigate()
  return (
    <IconButton label="Volver" onClick={() => (to ? nav(to) : window.history.length > 1 ? nav(-1) : nav('/'))}>
      <ArrowLeft size={22} />
    </IconButton>
  )
}

// ---------- chips y segmentado ----------
export function Chip({ selected, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...p}
      className={cx('inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-sm font-medium', selected ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-ink', className)}
    >
      {children}
    </button>
  )
}

export function Segmented<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-0.5 rounded-xl bg-sand p-[3px]">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx('h-9 flex-1 rounded-[9px] text-sm', o.value === value ? 'bg-white font-bold text-ink shadow-[0_1px_3px_rgba(35,26,20,.14)]' : 'font-medium text-muted')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ---------- campos ----------
export function Field({ label, hint, icon, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; icon?: ReactNode }) {
  const id = useId()
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="text-[13px] font-bold text-muted">{label}</label>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
      <div className="flex h-12 items-center gap-2.5 rounded-[14px] border border-line bg-white px-3.5 focus-within:border-ink">
        {icon && <span className="flex text-muted">{icon}</span>}
        <input id={id} {...p} className={cx('min-w-0 flex-1 bg-transparent text-[15px] outline-none', className)} />
      </div>
    </div>
  )
}

export function TextArea({ label, className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[13px] font-bold text-muted">{label}</label>
      <textarea id={id} {...p} className={cx('w-full resize-none rounded-[14px] border border-line bg-white px-3.5 py-3 text-[15px] leading-snug outline-none focus:border-ink', className)} />
    </div>
  )
}

export const SectionLabel = ({ children }: { children: ReactNode }) => <div className="mb-2 text-[13px] font-bold text-muted">{children}</div>

// ---------- identidad ----------
export function Avatar({ name, color = '#B83F24', size = 28, className }: { name: string | null | undefined; color?: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full border-2 border-paper font-bold text-white', className)}
      style={{ width: size, height: size, background: color, fontSize: size * 0.43 }}
    >
      {initial(name)}
    </span>
  )
}

const PERSON_COLORS = ['#B83F24', '#3F5B3A', '#2F4172', '#6E4800', '#5A3A78', '#245A55']
export const personColor = (id: string) => PERSON_COLORS[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % PERSON_COLORS.length]

export function Tile({ name, cuisine, size = 52 }: { name: string; cuisine: string | null; size?: number }) {
  const { bg, fg } = tileColors(cuisine ?? name)
  return (
    <div aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-xl font-display font-semibold" style={{ width: size, height: size, background: bg, color: fg, fontSize: size / 2 }}>
      {initial(name)}
    </div>
  )
}

export function Pill({ tone = 'tomato', children }: { tone?: 'tomato' | 'olive' | 'sand'; children: ReactNode }) {
  const t = { tomato: 'bg-tomato-soft text-tomato-dark', olive: 'bg-olive-soft text-olive', sand: 'bg-sand text-muted' }[tone]
  return <span className={cx('inline-block whitespace-nowrap rounded-[10px] px-2.5 py-0.5 text-xs font-bold', t)}>{children}</span>
}

// ---------- estrellas ----------
function StarShape({ fill, size }: { fill: 'full' | 'half' | 'empty'; size: number }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <clipPath id={id}><rect x="0" y="0" width="12" height="24" /></clipPath>
      </defs>
      <polygon points="12 2.5 15 9 22 9.8 16.8 14.6 18.2 21.5 12 18 5.8 21.5 7.2 14.6 2 9.8 9" fill={fill === 'full' ? '#C98A12' : '#E3D8C6'} />
      {fill === 'half' && <polygon clipPath={`url(#${id})`} points="12 2.5 15 9 22 9.8 16.8 14.6 18.2 21.5 12 18 5.8 21.5 7.2 14.6 2 9.8 9" fill="#C98A12" />}
    </svg>
  )
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${value} de 5`}>
      {[0, 1, 2, 3, 4].map((i) => <StarShape key={i} size={size} fill={value >= i + 1 ? 'full' : value >= i + 0.5 ? 'half' : 'empty'} />)}
    </span>
  )
}

/** Selector de nota de 0,5 a 5 con medias estrellas. */
export function StarsInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex justify-center gap-1" role="group" aria-label="Tu nota">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="relative inline-block" style={{ width: 44, height: 44 }}>
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <StarShape size={40} fill={value >= i + 1 ? 'full' : value >= i + 0.5 ? 'half' : 'empty'} />
          </span>
          <button type="button" aria-label={`${i + 0.5} estrellas`} onClick={() => onChange(i + 0.5)} className="absolute inset-y-0 left-0 w-1/2" />
          <button type="button" aria-label={`${i + 1} estrellas`} onClick={() => onChange(i + 1)} className="absolute inset-y-0 right-0 w-1/2" />
        </span>
      ))}
    </div>
  )
}

export function Dots({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[15px]">{label}</span>
      <span className="flex" role="group" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${label}: ${n}`} aria-pressed={value === n} onClick={() => onChange(value === n ? null : n)} className="flex size-9 items-center justify-center">
            <span className={cx('size-[22px] rounded-full', value != null && n <= value ? 'bg-olive' : 'bg-[#E3D8C6]')} />
          </button>
        ))}
      </span>
    </div>
  )
}

// ---------- estados ----------
export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-10 text-sm text-muted">
      <span className="size-5 animate-spin rounded-full border-2 border-line border-t-tomato" />
      {label}
    </div>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <div role="alert" className="rounded-xl bg-tomato-soft px-3.5 py-2.5 text-sm text-tomato-dark">{children}</div>
}

export function InfoNote({ children }: { children: ReactNode }) {
  return <div role="status" className="flex items-start gap-2.5 rounded-xl bg-olive-soft px-3.5 py-2.5 text-sm text-olive-dark"><Check size={18} className="mt-0.5 shrink-0 text-olive" /><div className="min-w-0">{children}</div></div>
}

export function PageHeader({ title, subtitle, left, right }: { title: string; subtitle?: string; left?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-center gap-3 pt-5 pb-3">
      {left}
      <div className="min-w-0 flex-1">
        <h1 className="m-0 truncate font-display text-[26px] leading-tight font-semibold">{title}</h1>
        {subtitle && <div className="text-[13px] text-muted">{subtitle}</div>}
      </div>
      {right}
    </header>
  )
}

export function ScoreBadge({ score }: { score: number | null }) {
  if (score == null) return <Pill>Pendiente</Pill>
  return (
    <div className="text-right">
      <div className="flex items-center justify-end gap-1 text-base font-bold"><Star size={18} fill="#C98A12" stroke="#C98A12" />{score.toLocaleString('es-ES', { minimumFractionDigits: 1 })}</div>
    </div>
  )
}
