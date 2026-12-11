import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { addCartItem, getEvent, getEventImageSource } from '../services/api.ts'
import type { OutletContext } from '../types/auth.ts'
import type { EventRecord } from '../types/events.ts'
import { getErrorMessage } from '../utils/errors.ts'
import { formatEventDate, formatPrice } from '../utils/format.ts'

type LoadStatus = 'loading' | 'ready' | 'error'

export default function EventDetails() {
  const { eventId } = useParams()
  const { user } = useOutletContext<OutletContext>()
  const navigate = useNavigate()
  const [event, setEvent] = useState<EventRecord | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  usePageMeta(
    event ? `${event.name} | Entradas UCB` : 'Detalle del evento | Entradas UCB',
    event?.details || 'Consulta la fecha, categoría, disponibilidad y detalles de este evento.',
  )

  useEffect(() => {
    let active = true
    setStatus('loading')
    getEvent(eventId)
      .then((result) => {
        if (active) {
          setEvent(result.event)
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
  }, [eventId])

  async function addToCart(): Promise<void> {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/eventos/${eventId}` } } })
      return
    }
    if (!event) return

    setMessage('')
    setError('')
    try {
      await addCartItem(user.token, event.eventId)
      setMessage('Se agregó una entrada al carrito.')
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    }
  }

  if (status === 'loading') {
    return <main className="page page--event-details"><p className="notice" role="status">Cargando evento…</p></main>
  }
  if (status === 'error' || !event) {
    return <main className="page page--event-details"><p className="notice notice--error" role="alert">{error || 'No se encontró el evento solicitado.'}</p><Link className="button" to="/">Volver a eventos</Link></main>
  }

  const available = Math.max(0, event.totalOfParticipants - event.amountSold)
  return (
    <main className="page page--event-details">
      <p className="breadcrumbs"><Link to="/">Todos los eventos</Link></p>
      <article className="event-detail">
        <p className="event-detail__category">{event.typeOfEvent}</p>
        <h1>{event.name}</h1>
        <img className="event-detail__image" src={getEventImageSource(event.imageUrl)} alt={event.imageAlt} />
        <p className="event-detail__description">{event.details || 'Más información próximamente.'}</p>
        <div className="event-detail__facts">
          <p>Fecha: <time dateTime={event.dateOfEvent}>{formatEventDate(event.dateOfEvent)}</time></p>
          <p>Precio por entrada: {formatPrice(event.priceForTicket)}</p>
          <p>Entradas disponibles: {available}</p>
        </div>
        <button className="button" type="button" onClick={() => void addToCart()} disabled={available === 0}>
          {available === 0 ? 'Agotado' : 'Agregar una entrada al carrito'}
        </button>
        {message && <p className="notice notice--success" role="status">{message}</p>}
        {error && <p className="notice notice--error" role="alert">{error}</p>}
      </article>
    </main>
  )
}
