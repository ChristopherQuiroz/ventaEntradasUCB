import type { Session, UserRole } from '../types/auth.ts'

const SESSION_KEY = 'entradas-ucb-session'

interface StoredSession extends Omit<Session, 'role'> {
  role: string
}

function isSession(value: unknown): value is StoredSession {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<StoredSession>
  return typeof candidate.token === 'string'
    && typeof candidate.userId === 'number'
    && typeof candidate.name === 'string'
    && typeof candidate.email === 'string'
    && (candidate.role === 'admin' || candidate.role === 'guest' || candidate.role === 'attendee')
}

function normalizeSession(session: StoredSession): Session {
  const role: UserRole = session.role === 'admin' ? 'admin' : 'guest'
  return { ...session, role }
}

export function getSession(): Session | null {
  const storedSession = window.localStorage.getItem(SESSION_KEY)
  if (!storedSession) return null

  try {
    const parsed: unknown = JSON.parse(storedSession)
    if (!isSession(parsed)) {
      window.localStorage.removeItem(SESSION_KEY)
      return null
    }
    return normalizeSession(parsed)
  } catch {
    window.localStorage.removeItem(SESSION_KEY)
    return null
  }
}

export function saveSession(session: Session): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  window.localStorage.removeItem(SESSION_KEY)
}
