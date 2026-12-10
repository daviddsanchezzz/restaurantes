import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { errMsg } from '../data/api'
import { BackButton, Button, ErrorNote, Field, InfoNote } from '../components/ui'
import { supabase } from '../lib/supabase'

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre'),
  email: z.email('Escribe un correo válido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
})

export default function RegisterPage() {
  const [params] = useSearchParams()
  const next = params.get('next')
  const suffix = next ? `?next=${encodeURIComponent(next)}` : ''
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmMail, setConfirmMail] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const parsed = schema.safeParse({ name, email: email.trim(), password })
    if (!parsed.success) return setError(parsed.error.issues[0].message)
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { data: { name: parsed.data.name }, emailRedirectTo: `${window.location.origin}${next && next.startsWith('/') ? next : '/'}` },
    })
    setBusy(false)
    if (error) return setError(errMsg(error))
    // Con la confirmación por correo activada no hay sesión hasta que pulsa el enlace.
    if (!data.session) setConfirmMail(true)
  }

  if (confirmMail)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-6 pt-10">
        <h1 className="m-0 font-display text-3xl font-semibold">Revisa tu correo</h1>
        <InfoNote>Hemos enviado un enlace de confirmación a <b>{email.trim()}</b>. Púlsalo para activar tu cuenta.</InfoNote>
        <Link to={`/entrar${suffix}`} className="font-bold text-tomato">Ya la he confirmado, entrar</Link>
      </main>
    )

  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 pt-5 pb-10">
      <BackButton to={`/entrar${suffix}`} />
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3.5" noValidate>
        <div>
          <h1 className="m-0 font-display text-3xl leading-tight font-semibold">Crea tu cuenta</h1>
          <p className="mt-1.5 text-sm text-muted">Tarda un minuto. Después puedes traer tus notas.</p>
        </div>
        <Field label="Tu nombre" autoComplete="name" placeholder="Cómo te verá tu pareja" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Correo electrónico" type="email" autoComplete="email" inputMode="email" placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Contraseña" hint="Mínimo 8 caracteres" type="password" autoComplete="new-password" placeholder="Crea una contraseña" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" disabled={busy}>{busy ? 'Creando…' : 'Crear cuenta'}</Button>
        <p className="text-center text-sm text-muted">¿Ya tienes cuenta? <Link to={`/entrar${suffix}`} className="font-bold text-tomato">Entrar</Link></p>
      </form>
    </main>
  )
}
