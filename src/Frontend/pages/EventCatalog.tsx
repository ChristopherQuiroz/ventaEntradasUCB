import { useEffect, useState } from 'react'
import type { FormEvent, ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { getEventImageSource, getEvents } from '../services/api.ts'
import type { EventRecord } from '../types/events.ts'
import { getErrorMessage } from '../utils/errors.ts'
import { formatEventDate, formatPrice } from '../utils/format.ts'

type LoadStatus = 'loading' | 'ready' | 'error'

export default function EventCatalog() {
  const [events, setEvents] = useState<EventRecord[]>([])
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [error, setError] = useState('')
  usePageMeta(
    'Eventos universitarios | Entradas UCB',
    'Explora actividades universitarias, descubre eventos próximos y encuentra tu siguiente experiencia en la UCB.',
  )

  useEffect(() => {
    let active = true

    async function loadEvents(): Promise<void> {
      setStatus('loading')
      setError('')
      try {
        const result = await getEvents(query)
        if (active) {
          setEvents(result.events)
          setStatus('ready')
        }
      } catch (requestError: unknown) {
        if (active) {
          setError(getErrorMessage(requestError))
          setStatus('error')
        }
      }
    }

    void loadEvents()
    return () => {
      active = false
    }
  }, [query])

  function submitSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setQuery(search.trim())
  }

  function updateSearch(event: ChangeEvent<HTMLInputElement>): void {
    setSearch(event.target.value)
  }

  return (
    <main className="page page--catalog">
      <section className="catalog-hero" aria-labelledby="page-title">
        <p className="eyebrow">Agenda UCB</p>
        <h1 id="page-title">Eventos para descubrir y vivir en comunidad</h1>
        <p className="catalog-hero__description">
          Entradas UCB reúne actividades universitarias para que encuentres espacios de aprendizaje,
          cultura y encuentro en un solo lugar.
        </p>
        <form className="event-search" onSubmit={submitSearch} role="search">
          <label htmlFor="event-search">Buscar eventos</label>
          <input
            id="event-search"
            name="search"
            value={search}
            onChange={updateSearch}
            placeholder="Nombre, descripción o categoría"
          />
          <button type="submit">Buscar</button>
          {query && (
            <button type="button" onClick={() => { setSearch(''); setQuery('') }}>
              Limpiar búsqueda
            </button>
          )}
        </form>
      </section>

      <section className="catalog-info" aria-labelledby="catalog-info-title">
        <div className="section-heading">
          <p className="eyebrow">Una agenda para la comunidad</p>
          <h2 id="catalog-info-title">La vida universitaria también se vive fuera del aula</h2>
        </div>
        <div className="catalog-info__grid">
          <article>
            <h3>Aprende</h3>
            <p>Encuentra conversatorios, talleres y encuentros que conectan ideas y disciplinas.</p>
          </article>
          <article>
            <h3>Participa</h3>
            <p>Descubre propuestas académicas, culturales y sociales abiertas a la comunidad.</p>
          </article>
          <article>
            <h3>Conecta</h3>
            <p>Comparte experiencias con estudiantes, docentes y personas invitadas.</p>
          </article>
        </div>
      </section>

      <section className="catalog-how" aria-labelledby="catalog-how-title">
        <div className="section-heading">
          <p className="eyebrow">Simple y claro</p>
          <h2 id="catalog-how-title">Encuentra tu próxima experiencia</h2>
        </div>
        <ol className="catalog-how__steps">
          <li><strong>Explora.</strong> Revisa fechas, categorías y detalles de cada actividad.</li>
          <li><strong>Elige.</strong> Consulta la disponibilidad y selecciona tus entradas.</li>
          <li><strong>Disfruta.</strong> Encuentra tus entradas confirmadas en tu cuenta.</li>
        </ol>
      </section>

      <section className="event-section" aria-labelledby="events-title">
        <div className="section-heading">
          <p className="eyebrow">Vive la experiencia</p>
          <h2 id="events-title">Próximos eventos</h2>
        </div>
        {status === 'loading' && <p className="notice" role="status">Cargando eventos…</p>}
        {status === 'error' && <p className="notice notice--error" role="alert">{error}</p>}
        {status === 'ready' && events.length === 0 && (
          <p className="notice">No encontramos eventos con esos criterios.</p>
        )}
        {status === 'ready' && events.length > 0 && (
          <ul className="event-grid">
            {events.map((event) => (
              <li className="event-grid__item" key={event.eventId}>
                <article className="event-card">
                  <img
                    className="event-card__image"
                    src={getEventImageSource(event.imageUrl)}
                    alt={event.imageAlt}
                    loading="lazy"
                    decoding="async"
                  />
                  <p className="event-card__category">{event.typeOfEvent}</p>
                  <h3 className="event-card__title">
                    <Link to={`/eventos/${event.eventId}`}>{event.name}</Link>
                  </h3>
                  <p className="event-card__description">{event.details || 'Más información próximamente.'}</p>
                  <p className="event-card__meta">
                    <time dateTime={event.dateOfEvent}>{formatEventDate(event.dateOfEvent)}</time>
                  </p>
                  <p className="event-card__price">Entrada: {formatPrice(event.priceForTicket)}</p>
                  <p className="event-card__availability">
                    {Math.max(0, event.totalOfParticipants - event.amountSold)} espacios disponibles
                  </p>
                  <Link className="button" to={`/eventos/${event.eventId}`}>Ver evento</Link>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
