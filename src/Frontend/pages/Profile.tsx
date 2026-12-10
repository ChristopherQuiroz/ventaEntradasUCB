import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { revokeSession } from '../services/api.ts'
import { clearSession } from '../services/session.ts'
import type { OutletContext } from '../types/auth.ts'
import { getErrorMessage } from '../utils/errors.ts'

function displayValue(value: string): string {
  return value || 'No especificado'
}

export default function Profile() {
  const { user, setUser } = useOutletContext<OutletContext>()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  usePageMeta('Mi perfil | Entradas UCB', 'Consulta la información de tu cuenta de Entradas UCB.')

  async function logout(): Promise<void> {
    if (!user) return
    setBusy(true)
    setError('')
    try {
      await revokeSession(user.token)
      clearSession()
      setUser(null)
      navigate('/login', { replace: true })
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  if (!user) return null

  return (
    <main className="page page--profile">
      <section className="profile-card" aria-labelledby="profile-title">
        <p className="eyebrow">Tu cuenta</p>
        <h1 id="profile-title">Mi perfil</h1>
        <dl className="profile-details">
          <div>
            <dt>Nombre</dt>
            <dd>{displayValue(user.name)}</dd>
          </div>
          <div>
            <dt>Correo electrónico</dt>
            <dd>{displayValue(user.email)}</dd>
          </div>
          <div>
            <dt>Teléfono</dt>
            <dd>{displayValue(user.cellPhone)}</dd>
          </div>
          <div>
            <dt>Ciudad o región</dt>
            <dd>{displayValue(user.region)}</dd>
          </div>
          <div>
            <dt>Tipo de cuenta</dt>
            <dd>{user.role === 'admin' ? 'Administrador' : 'Invitado'}</dd>
          </div>
        </dl>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <button className="button button--secondary" type="button" onClick={() => void logout()} disabled={busy}>
          {busy ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </section>
    </main>
  )
}
