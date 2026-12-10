import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import SiteLayout from '../components/SiteLayout.tsx'
import ProtectedRoute from '../components/ProtectedRoute.tsx'
import Access from '../pages/Access.tsx'
import AdminEvents from '../pages/AdminEvents.tsx'
import AdminUsers from '../pages/AdminUsers.tsx'
import Cart from '../pages/Cart.tsx'
import EventCatalog from '../pages/EventCatalog.tsx'
import EventDetails from '../pages/EventDetails.tsx'
import MyTickets from '../pages/MyTickets.tsx'
import NotFound from '../pages/NotFound.tsx'
import Profile from '../pages/Profile.tsx'
import Register from '../pages/Register.tsx'
import { ApiRequestError, verifySession } from '../services/api.ts'
import { clearSession, getSession } from '../services/session.ts'
import type { Session } from '../types/auth.ts'

export default function AppRoutes() {
  const [session, setSession] = useState<Session | null>(getSession)
  const [ready, setReady] = useState(false)
  const [verificationError, setVerificationError] = useState('')

  useEffect(() => {
    let active = true

    async function verify(): Promise<void> {
      const storedSession = getSession()
      if (!storedSession?.token) {
        setSession(null)
        setReady(true)
        return
      }

      try {
        const result = await verifySession(storedSession.token)
        if (active) {
          const verifiedSession = { ...storedSession, ...result.user, token: storedSession.token }
          setSession(verifiedSession)
        }
      } catch (error: unknown) {
        if (active) {
          if (error instanceof ApiRequestError && error.status === 401) {
            clearSession()
            setSession(null)
          } else {
            setSession(storedSession)
            setVerificationError(
              'No se pudo validar la sesión con el servidor. Las acciones protegidas pueden no estar disponibles.',
            )
          }
        }
      } finally {
        if (active) setReady(true)
      }
    }

    const handleSessionChange = (): void => setSession(getSession())
    window.addEventListener('sessionchange', handleSessionChange)
    void verify()

    return () => {
      active = false
      window.removeEventListener('sessionchange', handleSessionChange)
    }
  }, [])

  if (!ready) {
    return <main><p role="status">Verificando sesión…</p></main>
  }

  return (
    <Routes>
      <Route element={<SiteLayout user={session} setUser={setSession} sessionError={verificationError} />}>
        <Route index element={<EventCatalog />} />
        <Route path="eventos/:eventId" element={<EventDetails />} />
        <Route path="login" element={<Access />} />
        <Route path="registro" element={<Register />} />
        <Route path="perfil" element={<ProtectedRoute user={session}><Profile /></ProtectedRoute>} />
        <Route path="carrito" element={<ProtectedRoute user={session}><Cart /></ProtectedRoute>} />
        <Route path="mis-entradas" element={<ProtectedRoute user={session}><MyTickets /></ProtectedRoute>} />
        <Route
          path="admin/eventos"
          element={<ProtectedRoute user={session} requiredRole="admin"><AdminEvents /></ProtectedRoute>}
        />
        <Route
          path="admin/usuarios"
          element={<ProtectedRoute user={session} requiredRole="admin"><AdminUsers /></ProtectedRoute>}
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
