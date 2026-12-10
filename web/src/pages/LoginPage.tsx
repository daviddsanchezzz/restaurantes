import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { errMsg } from '../data/api'
import { AuthHero } from '../components/AuthHero'
import { Button, ErrorNote, Field, InfoNote } from '../components/ui'
import { supabase } from '../lib/supabase'

const schema = z.object({ email: z.email('Escribe un correo válido'), password: z.string().min(1, 'Escribe tu contraseña') })

export default function LoginPage() {
  const [params] = useSearchParams()
  const next = params.get('next')
  const suffix = next ? `?next=${encodeURIComponent(next)}` : ''
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    const parsed = schema.safeParse({ email: email.trim(), password })
    if (!parsed.success) return setError(parsed.error.issues[0].message)
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword(parsed.data)
    setBusy(false)
    if (error) setError(errMsg(error))
    // si todo va bien, AuthLayout detecta la sesión y redirige
  }

  async function forgot() {
    setError(null)
    const parsed = z.email().safeParse(email.trim())
    if (!parsed.success) return setError('Escribe tu correo arriba y vuelve a pulsar “¿La olvidaste?”.')
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${window.location.origin}/ajustes` })
    if (error) setError(errMsg(error))
    else setInfo('Te hemos enviado un enlace para crear una contraseña nueva.')
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md pb-10">
      <AuthHero />
      <form onSubmit={submit} className="flex flex-col gap-3.5 px-6 pt-6" noValidate>
        <div>
          <h1 className="m-0 font-display text-3xl leading-tight font-semibold">Entra en Mesa</h1>
          <p className="mt-1.5 text-sm text-muted">Tus restaurantes, en un mapa. Para ir con quien quieras.</p>
        </div>
        <Field label="Correo electrónico" type="email" autoComplete="email" inputMode="email" placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Contraseña"
          hint={<button type="button" onClick={forgot} className="text-[13px] font-bold text-tomato">¿La olvidaste?</button>}
          type="password" autoComplete="current-password" placeholder="Tu contraseña" value={password} onChange={(e) => setPassword(e.target.value)}
        />
        {error && <ErrorNote>{error}</ErrorNote>}
        {info && <InfoNote>{info}</InfoNote>}
        <Button type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</Button>
        <p className="mt-1 text-center text-sm text-muted">¿Primera vez? <Link to={`/registro${suffix}`} className="font-bold text-tomato">Crear cuenta</Link></p>
      </form>
    </main>
  )
}
