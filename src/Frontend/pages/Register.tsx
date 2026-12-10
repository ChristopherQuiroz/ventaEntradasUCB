import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { register } from '../services/api.ts'
import { saveSession } from '../services/session.ts'
import type { OutletContext, RegistrationForm } from '../types/auth.ts'
import { getErrorMessage } from '../utils/errors.ts'
import type { FormErrors } from '../utils/validation.ts'
import { validateEmail, validatePassword, validateRegistrationName } from '../utils/validation.ts'

function validateRegistration(form: RegistrationForm): FormErrors {
  const errors: FormErrors = {
    name: validateRegistrationName(form.name),
    email: validateEmail(form.email),
    password: validatePassword(form.password, 8),
  }
  if (form.email.trim().length > 254) errors.email = 'El correo no puede superar los 254 caracteres.'
  if (form.cellPhone && !/^(?=.*\d)[0-9+()\-\s]{6,30}$/.test(form.cellPhone)) {
    errors.cellPhone = 'Ingresa un teléfono válido de 6 a 30 caracteres.'
  }
  if (form.region.length > 100) errors.region = 'La región no puede superar los 100 caracteres.'
  return errors
}

export default function Register() {
  const { user: currentUser } = useOutletContext<OutletContext>()
  const navigate = useNavigate()
  const [form, setForm] = useState<RegistrationForm>({
    name: '',
    email: '',
    password: '',
    cellPhone: '',
    region: '',
  })
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  usePageMeta(
    'Crear cuenta | Entradas UCB',
    'Crea una cuenta para participar en eventos universitarios y administrar tus entradas.',
  )

  function change(event: ChangeEvent<HTMLInputElement>): void {
    const name = event.target.name as keyof RegistrationForm
    const nextForm = { ...form, [name]: event.target.value }
    setForm(nextForm)
    if (fieldErrors[name]) setFieldErrors(validateRegistration(nextForm))
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setError('')
    const errors = validateRegistration(form)
    setFieldErrors(errors)
    const firstInvalid = Object.keys(errors).find((field) => errors[field])
    if (firstInvalid) {
      document.getElementById(`register-${firstInvalid}`)?.focus()
      return
    }

    setBusy(true)
    try {
      const session = await register(form)
      saveSession(session)
      window.dispatchEvent(new Event('sessionchange'))
      navigate('/', { replace: true })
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
      <section className="auth-card auth-card--register">
        <p className="eyebrow">Únete a la comunidad</p>
        <h1>Crear cuenta</h1>
        <form className="form-stack" noValidate onSubmit={submit}>
          <label htmlFor="register-name">Nombre completo</label>
          <input id="register-name" name="name" value={form.name} onChange={change} autoComplete="name" required maxLength={120} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'register-name-error' : undefined} />
          {fieldErrors.name && <p className="field-error" id="register-name-error" role="alert">{fieldErrors.name}</p>}
          <label htmlFor="register-email">Correo electrónico</label>
          <input id="register-email" name="email" type="email" value={form.email} onChange={change} autoComplete="email" required maxLength={254} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? 'register-email-error' : undefined} />
          {fieldErrors.email && <p className="field-error" id="register-email-error" role="alert">{fieldErrors.email}</p>}
          <label htmlFor="register-password">Contraseña</label>
          <input id="register-password" name="password" type="password" value={form.password} onChange={change} autoComplete="new-password" required minLength={8} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? 'register-password-error' : undefined} />
          {fieldErrors.password && <p className="field-error" id="register-password-error" role="alert">{fieldErrors.password}</p>}
          <label htmlFor="register-phone">Teléfono (opcional)</label>
          <input id="register-phone" name="cellPhone" type="tel" value={form.cellPhone} onChange={change} autoComplete="tel" maxLength={30} aria-invalid={Boolean(fieldErrors.cellPhone)} aria-describedby={fieldErrors.cellPhone ? 'register-cellPhone-error' : undefined} />
          {fieldErrors.cellPhone && <p className="field-error" id="register-cellPhone-error" role="alert">{fieldErrors.cellPhone}</p>}
          <label htmlFor="register-region">Ciudad o región (opcional)</label>
          <input id="register-region" name="region" value={form.region} onChange={change} autoComplete="address-level1" maxLength={100} aria-invalid={Boolean(fieldErrors.region)} aria-describedby={fieldErrors.region ? 'register-region-error' : undefined} />
          {fieldErrors.region && <p className="field-error" id="register-region-error" role="alert">{fieldErrors.region}</p>}
          {error && <p className="notice notice--error" role="alert">{error}</p>}
          <button className="button" type="submit" disabled={busy}>
            {busy ? 'Creando cuenta…' : 'Registrarme'}
          </button>
        </form>
        <p className="auth-card__footnote">¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link></p>
      </section>
    </main>
  )
}
