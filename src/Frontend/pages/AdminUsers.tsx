import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { getAdminUsers, updateUserRole } from '../services/api.ts'
import type { ManagedUser, OutletContext, UserRole } from '../types/auth.ts'
import { getErrorMessage } from '../utils/errors.ts'

type LoadStatus = 'loading' | 'ready' | 'error'

const roleLabels: Record<UserRole, string> = {
  admin: 'Administrador',
  guest: 'Invitado',
}

export default function AdminUsers() {
  const { user } = useOutletContext<OutletContext>()
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [roleDrafts, setRoleDrafts] = useState<Record<number, UserRole>>({})
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [busyUserId, setBusyUserId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const token = user?.token

  usePageMeta('Administrar usuarios | Entradas UCB', 'Consulta las cuentas y administra sus roles.')

  const refresh = useCallback(async (): Promise<void> => {
    if (!token) return
    try {
      const result = await getAdminUsers(token)
      setUsers(result.users)
      setRoleDrafts({})
      setStatus('ready')
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
      setStatus('error')
    }
  }, [token])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return users
    return users.filter((account) =>
      `${account.name} ${account.email} ${roleLabels[account.role]}`.toLocaleLowerCase().includes(query),
    )
  }, [search, users])

  const adminCount = users.filter((account) => account.role === 'admin').length

  function changeSearch(event: ChangeEvent<HTMLInputElement>): void {
    setSearch(event.target.value)
  }

  function changeRole(userId: number, event: ChangeEvent<HTMLSelectElement>): void {
    setRoleDrafts((drafts) => ({ ...drafts, [userId]: event.target.value as UserRole }))
  }

  async function saveRole(account: ManagedUser): Promise<void> {
    if (!token) return
    const role = roleDrafts[account.userId] ?? account.role
    if (role === account.role) return

    setBusyUserId(account.userId)
    setError('')
    setMessage('')
    try {
      await updateUserRole(token, account.userId, role)
      setUsers((current) => current.map((item) =>
        item.userId === account.userId ? { ...item, role } : item,
      ))
      setRoleDrafts((drafts) => {
        const nextDrafts = { ...drafts }
        delete nextDrafts[account.userId]
        return nextDrafts
      })
      setMessage(`El rol de ${account.name} se actualizó a ${roleLabels[role].toLowerCase()}.`)
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusyUserId(null)
    }
  }

  if (!user) return null

  return (
    <main className="page page--admin-users">
      <p className="eyebrow">Panel de gestión</p>
      <h1>Administrar usuarios</h1>
      <p className="admin-users-intro">
        Consulta las cuentas registradas y asigna los roles de administrador o invitado.
      </p>

      <section className="admin-users-section" aria-labelledby="admin-users-heading">
        <div className="admin-users-toolbar">
          <h2 id="admin-users-heading">Usuarios registrados</h2>
          <label className="admin-users-search">
            <span>Buscar por nombre, correo o rol</span>
            <input
              type="search"
              value={search}
              onChange={changeSearch}
              placeholder="Ej. ana@correo.com"
            />
          </label>
        </div>

        {status === 'loading' && <p className="notice" role="status">Cargando usuarios…</p>}
        {status === 'error' && <p className="notice notice--error" role="alert">{error}</p>}
        {status === 'ready' && filteredUsers.length === 0 && (
          <p className="notice">{users.length ? 'No hay usuarios que coincidan con la búsqueda.' : 'No hay usuarios registrados.'}</p>
        )}
        {message && <p className="notice notice--success" role="status">{message}</p>}

        {status === 'ready' && filteredUsers.length > 0 && (
          <ul className="admin-users-list">
            {filteredUsers.map((account) => {
              const isCurrentUser = account.userId === user.userId
              const isLastAdmin = account.role === 'admin' && adminCount <= 1
              const selectedRole = roleDrafts[account.userId] ?? account.role
              const isSaving = busyUserId === account.userId

              return (
                <li className="admin-users-list__item" key={account.userId}>
                  <article className="admin-user-card">
                    <div className="admin-user-card__identity">
                      <h3>{account.name}</h3>
                      <p><a href={`mailto:${account.email}`}>{account.email}</a></p>
                      <p>Rol actual: <strong>{roleLabels[account.role]}</strong></p>
                      {isCurrentUser && <p className="admin-user-card__hint">No puedes cambiar tu propio rol.</p>}
                      {!isCurrentUser && isLastAdmin && (
                        <p className="admin-user-card__hint">Este es el último administrador y no puede degradarse.</p>
                      )}
                    </div>
                    <div className="admin-user-card__controls">
                      <label htmlFor={`user-role-${account.userId}`}>Nuevo rol</label>
                      <select
                        id={`user-role-${account.userId}`}
                        aria-label={`Rol de ${account.name}`}
                        value={selectedRole}
                        onChange={(event) => changeRole(account.userId, event)}
                        disabled={isCurrentUser || isSaving}
                      >
                        <option value="guest" disabled={isLastAdmin}>Invitado</option>
                        <option value="admin">Administrador</option>
                      </select>
                      <button
                        className="button"
                        type="button"
                        onClick={() => void saveRole(account)}
                        disabled={isCurrentUser || isSaving || selectedRole === account.role}
                      >
                        {isSaving ? 'Guardando…' : `Actualizar rol de ${account.name}`}
                      </button>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      {error && status !== 'error' && <p className="notice notice--error" role="alert">{error}</p>}
    </main>
  )
}
