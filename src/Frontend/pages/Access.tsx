import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { login } from '../services/api.ts'
import { saveSession } from '../services/session.ts'
import type { OutletContext } from '../types/auth.ts'
import { getErrorMessage } from '../utils/errors.ts'
import { validateEmail, validatePassword } from '../utils/validation.ts'

interface LoginErrors {
  email?: string
  password?: string
}

export default function Access() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<LoginErrors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { user: currentUser } = useOutletContext<OutletContext>()
  const location = useLocation()
  const navigate = useNavigate()
  const routeState = location.state as { from?: { pathname?: string } } | null
  const destination = routeState?.from?.pathname ?? '/'
  usePageMeta(
    'Iniciar sesión | Entradas UCB',
    'Ingresa a tu cuenta para gestionar tus entradas y actividades de la UCB.',
  )

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setError('')
    const errors = {
      email: validateEmail(email),
      password: validatePassword(password),
    }
    setFieldErrors(errors)

    if (errors.email || errors.password) {
      document.getElementById(errors.email ? 'login-email' : 'login-password')?.focus()
      return
    }

    setBusy(true)
    try {
      const session = await login({ email: email.trim(), password })
      saveSession(session)
      window.dispatchEvent(new Event('sessionchange'))
      navigate(destination, { replace: true })
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  if (currentUser) {
    return <main className="page page--auth"><section className="auth-card"><p>Ya iniciaste sesión.</p><Link className="button" to="/">Ir a eventos</Link></section></main>
  }

  return (
    <main className="page page--auth">
      <section className="auth-card">
        <p className="eyebrow">Bienvenido de nuevo</p>
        <h1>Iniciar sesión</h1>
        <form className="form-stack" noValidate onSubmit={submit}>
          <label htmlFor="login-email">Correo electrónico</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              const value = event.target.value
              setEmail(value)
              setFieldErrors((previous) => ({
                ...previous,
                email: previous.email ? validateEmail(value) : '',
              }))
              setError('')
            }}
          />
          {fieldErrors.email && <p className="field-error" id="login-email-error" role="alert">{fieldErrors.email}</p>}
          <label htmlFor="login-password">Contraseña</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            required
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              const value = event.target.value
              setPassword(value)
              setFieldErrors((previous) => ({
                ...previous,
                password: previous.password ? validatePassword(value) : '',
              }))
              setError('')
            }}
          />
          {fieldErrors.password && <p className="field-error" id="login-password-error" role="alert">{fieldErrors.password}</p>}
          {error && <p className="notice notice--error" role="alert">{error}</p>}
          <button className="button" type="submit" disabled={busy}>
            {busy ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
        <p className="auth-card__footnote">¿Todavía no tienes cuenta? <Link to="/registro">Crear cuenta</Link></p>
      </section>
    </main>
  )
}
