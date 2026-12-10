import { useEffect, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { getMyTickets } from '../services/api.ts'
import type { OutletContext } from '../types/auth.ts'
import type { TicketRecord } from '../types/events.ts'
import { getErrorMessage } from '../utils/errors.ts'
import { formatEventDate } from '../utils/format.ts'

type LoadStatus = 'loading' | 'ready' | 'error'

export default function MyTickets() {
  const { user } = useOutletContext<OutletContext>()
  const location = useLocation()
  const [tickets, setTickets] = useState<TicketRecord[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [error, setError] = useState('')
  const token = user?.token
  const locationState = location.state as { confirmation?: number } | null
  usePageMeta('Mis entradas | Entradas UCB', 'Consulta las entradas que tienes para tus próximos eventos.')

  useEffect(() => {
    let active = true
    if (!token) return () => { active = false }

    getMyTickets(token)
      .then((result) => {
        if (active) {
          setTickets(result.tickets)
          setStatus('ready')
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(getErrorMessage(requestError))
          setStatus('error')
        }
      })

    return () => {
      active = false
    }
  }, [token])

  if (!user) return null

  return (
    <main className="page page--tickets">
      <p className="eyebrow">Tus eventos</p>
      <h1>Mis entradas</h1>
      {(locationState?.confirmation ?? 0) > 0 && (
        <p className="notice notice--success" role="status">Se emitieron {locationState?.confirmation} entrada(s). Este checkout no realizó un cobro.</p>
      )}
      {status === 'loading' && <p className="notice" role="status">Cargando entradas…</p>}
      {status === 'error' && <p className="notice notice--error" role="alert">{error}</p>}
      {status === 'ready' && tickets.length === 0 && <p className="notice">Aún no tienes entradas.</p>}
      {status === 'ready' && tickets.length > 0 && (
        <ul className="ticket-list">
          {tickets.map((ticket) => (
            <li className="ticket-list__item" key={ticket.ticketId}>
              <article className="ticket-card">
                <p className="ticket-card__number">Entrada #{ticket.ticketId}</p>
                <h2>{ticket.eventName}</h2>
                <p className="ticket-card__category">{ticket.typeOfEvent}</p>
                <p><time dateTime={ticket.dateOfEvent}>{formatEventDate(ticket.dateOfEvent)}</time></p>
                <p>Emitida: <time dateTime={ticket.issuedAt}>{formatEventDate(ticket.issuedAt)}</time></p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
