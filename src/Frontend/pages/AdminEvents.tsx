import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { createEvent, deleteEvent, getAdminEvents, getEventImageSource, updateEvent } from '../services/api.ts'
import type { OutletContext } from '../types/auth.ts'
import type { EventFormValues, EventRecord } from '../types/events.ts'
import { getErrorMessage } from '../utils/errors.ts'
import { formatEventDate, formatPrice, parseEventDate } from '../utils/format.ts'
import { validateEventForm, type FormErrors } from '../utils/validation.ts'

const emptyForm: EventFormValues = {
  name: '',
  details: '',
  dateOfEvent: '',
  typeOfEvent: '',
  priceForTicket: '',
  totalOfParticipants: '',
}

type LoadStatus = 'loading' | 'ready' | 'error'

function toPayload(form: EventFormValues) {
  return {
    ...form,
    dateOfEvent: new Date(form.dateOfEvent).toISOString(),
    priceForTicket: Number(form.priceForTicket),
    totalOfParticipants: Number(form.totalOfParticipants),
  }
}

function toLocalDateTimeInput(value: string): string {
  const date = parseEventDate(value)
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

function localDateTimeNow(): string {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function AdminEvents() {
  const { user } = useOutletContext<OutletContext>()
  const [events, setEvents] = useState<EventRecord[]>([])
  const [form, setForm] = useState<EventFormValues>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({})
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [selectedImageUrl, setSelectedImageUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const token = user?.token
  const editingEvent = events.find((event) => event.eventId === editingId)
  const summary = events.reduce(
    (totals, event) => ({
      sold: totals.sold + event.amountSold,
      available: totals.available + Math.max(0, event.totalOfParticipants - event.amountSold),
    }),
    { sold: 0, available: 0 },
  )
  usePageMeta('Administrar eventos | Entradas UCB', 'Crea, actualiza y administra eventos universitarios.')

  useEffect(() => {
    if (!selectedImage) {
      setSelectedImageUrl('')
      return
    }
    const objectUrl = URL.createObjectURL(selectedImage)
    setSelectedImageUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [selectedImage])

  const refresh = useCallback(async (): Promise<void> => {
    if (!token) return
    try {
      const result = await getAdminEvents(token)
      setEvents(result.events)
      setStatus('ready')
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
      setStatus('error')
    }
  }, [token])

  useEffect(() => {
    void refresh()
  }, [refresh])

  function change(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void {
    const name = event.target.name as keyof EventFormValues
    const nextForm = { ...form, [name]: event.target.value }
    setForm(nextForm)
    if (fieldErrors[name]) {
      setFieldErrors(validateEventForm(nextForm, Math.max(1, editingEvent?.amountSold ?? 0)))
    }
  }

  function beginEdit(event: EventRecord): void {
    setEditingId(event.eventId)
    setError('')
    setMessage('')
    setFieldErrors({})
    setSelectedImage(null)
    setForm({
      name: event.name,
      details: event.details,
      dateOfEvent: toLocalDateTimeInput(event.dateOfEvent),
      typeOfEvent: event.typeOfEvent,
      priceForTicket: String(event.priceForTicket),
      totalOfParticipants: String(event.totalOfParticipants),
    })
    document.getElementById('event-form-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function resetForm(): void {
    setForm(emptyForm)
    setEditingId(null)
    setFieldErrors({})
    setSelectedImage(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!token) return
    setError('')
    setMessage('')
    const errors = validateEventForm(form, Math.max(1, editingEvent?.amountSold ?? 0))
    setFieldErrors(errors)
    const firstInvalid = Object.keys(errors).find((field) => errors[field])
    if (firstInvalid) {
      document.getElementById(`admin-event-${firstInvalid}`)?.focus()
      return
    }

    setBusy(true)
    const wasEditing = editingId !== null
    try {
      if (editingId !== null) {
        await updateEvent(token, editingId, toPayload(form), selectedImage ?? undefined)
      } else {
        await createEvent(token, toPayload(form), selectedImage ?? undefined)
      }
      resetForm()
      setMessage(wasEditing ? 'Se han guardado los cambios.' : 'El evento se creó correctamente.')
      await refresh()
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function remove(eventId: number): Promise<void> {
    if (!token || !window.confirm('¿Eliminar este evento?')) return
    setDeletingId(eventId)
    setError('')
    setMessage('')
    try {
      await deleteEvent(token, eventId)
      setMessage('El evento se eliminó correctamente.')
      await refresh()
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError))
    } finally {
      setDeletingId(null)
    }
  }

  function fieldError(name: keyof EventFormValues): string | undefined {
    return fieldErrors[name]
  }

  if (!user) return null

  return (
    <main className="page page--admin">
      <p className="eyebrow">Panel de gestión</p>
      <h1>Administrar eventos</h1>
      <p className="admin-intro">Crea eventos y administra fechas, cupos y detalles desde un solo lugar.</p>
      {status === 'ready' && (
        <section className="admin-summary" aria-label="Resumen de eventos">
          <article className="admin-summary__item"><p>Eventos registrados</p><strong>{events.length}</strong></article>
          <article className="admin-summary__item"><p>Entradas emitidas</p><strong>{summary.sold}</strong></article>
          <article className="admin-summary__item"><p>Cupos disponibles</p><strong>{summary.available}</strong></article>
        </section>
      )}
      <section className="admin-section admin-form-section" aria-labelledby="event-form-title">
        <h2 id="event-form-title">{editingId !== null ? 'Editar evento' : 'Crear evento'}</h2>
        {message && <p className="notice notice--success" role="status" aria-live="polite">{message}</p>}
        {editingEvent && <p className="admin-form-hint">Entradas ya emitidas: {editingEvent.amountSold}. El aforo total no puede ser menor a esa cantidad.</p>}
        <form className="form-grid" noValidate onSubmit={(event) => void submit(event)}>
          <label htmlFor="admin-event-name">Nombre</label>
          <input id="admin-event-name" name="name" value={form.name} onChange={change} required maxLength={160} aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name') ? 'admin-event-name-error' : undefined} />
          {fieldError('name') && <p className="field-error" id="admin-event-name-error" role="alert">{fieldError('name')}</p>}
          <label htmlFor="admin-event-details">Descripción</label>
          <textarea id="admin-event-details" name="details" value={form.details} onChange={change} maxLength={2000} />
          <label htmlFor="admin-event-date">Fecha y hora</label>
          <input id="admin-event-date" name="dateOfEvent" type="datetime-local" min={localDateTimeNow()} value={form.dateOfEvent} onChange={change} required aria-invalid={Boolean(fieldError('dateOfEvent'))} aria-describedby={fieldError('dateOfEvent') ? 'admin-event-date-error' : undefined} />
          {fieldError('dateOfEvent') && <p className="field-error" id="admin-event-date-error" role="alert">{fieldError('dateOfEvent')}</p>}
          <label htmlFor="admin-event-type">Categoría</label>
          <input id="admin-event-type" name="typeOfEvent" value={form.typeOfEvent} onChange={change} required maxLength={80} aria-invalid={Boolean(fieldError('typeOfEvent'))} aria-describedby={fieldError('typeOfEvent') ? 'admin-event-type-error' : undefined} />
          {fieldError('typeOfEvent') && <p className="field-error" id="admin-event-type-error" role="alert">{fieldError('typeOfEvent')}</p>}
          <label htmlFor="admin-event-price">Precio (BOB)</label>
          <input id="admin-event-price" name="priceForTicket" type="number" min="0" step="0.01" value={form.priceForTicket} onChange={change} required aria-invalid={Boolean(fieldError('priceForTicket'))} aria-describedby={fieldError('priceForTicket') ? 'admin-event-price-error' : undefined} />
          {fieldError('priceForTicket') && <p className="field-error" id="admin-event-price-error" role="alert">{fieldError('priceForTicket')}</p>}
          <label htmlFor="admin-event-capacity">Aforo total (cupos)</label>
          <input id="admin-event-capacity" name="totalOfParticipants" type="number" min={Math.max(1, editingEvent?.amountSold ?? 0)} step="1" value={form.totalOfParticipants} onChange={change} required aria-invalid={Boolean(fieldError('totalOfParticipants'))} aria-describedby={fieldError('totalOfParticipants') ? 'admin-event-capacity-error' : undefined} />
          {fieldError('totalOfParticipants') && <p className="field-error" id="admin-event-capacity-error" role="alert">{fieldError('totalOfParticipants')}</p>}
          <label htmlFor="admin-event-image">Imagen del evento (opcional)</label>
          <input
            id="admin-event-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event: ChangeEvent<HTMLInputElement>) => setSelectedImage(event.target.files?.[0] ?? null)}
            aria-describedby="admin-event-image-hint"
          />
          <p className="admin-image-hint" id="admin-event-image-hint">
            JPG, PNG o WebP; máximo 5 MB. Si no eliges una imagen, se usará la imagen predeterminada.
            {editingId !== null && ' Si no eliges otra imagen, se conservará la actual.'}
          </p>
          <img
            className="admin-event-image-preview"
            src={selectedImageUrl || getEventImageSource(editingEvent?.imageUrl ?? 'assets/placeholder.webp')}
            alt={editingEvent?.imageAlt ?? 'photo_for_event_new'}
          />
          <button className="button" type="submit" disabled={busy}>{busy ? 'Guardando…' : editingId !== null ? 'Guardar cambios' : 'Crear evento'}</button>
          {editingId !== null && <button className="button button--secondary" type="button" onClick={resetForm}>Cancelar edición</button>}
        </form>
      </section>

      <section className="admin-section" aria-labelledby="admin-events-title">
        <h2 id="admin-events-title">Eventos registrados</h2>
        {status === 'loading' && <p className="notice" role="status">Cargando eventos…</p>}
        {status === 'error' && <p className="notice notice--error" role="alert">{error}</p>}
        {status === 'ready' && events.length === 0 && <p className="notice">No hay eventos registrados.</p>}
        {status === 'ready' && events.length > 0 && (
          <ul className="admin-event-list">
            {events.map((event) => (
              <li className="admin-event-list__item" key={event.eventId}>
                <article className="admin-event-card">
                  <img
                    className="admin-event-card__image"
                    src={getEventImageSource(event.imageUrl)}
                    alt={event.imageAlt}
                    loading="lazy"
                    decoding="async"
                  />
                  <h3>{event.name}</h3>
                  <p><time dateTime={parseEventDate(event.dateOfEvent).toISOString()}>{formatEventDate(event.dateOfEvent)}</time></p>
                  <p>{event.typeOfEvent} · {formatPrice(event.priceForTicket)}</p>
                  <p className="admin-event-card__capacity">Vendidas: {event.amountSold} / {event.totalOfParticipants}</p>
                  <p>Disponibles: {Math.max(0, event.totalOfParticipants - event.amountSold)}</p>
                  <div className="admin-event-card__actions">
                    <button className="button button--secondary" type="button" onClick={() => beginEdit(event)} disabled={busy || deletingId !== null}>Editar</button>
                    <button className="button button--danger" type="button" onClick={() => void remove(event.eventId)} disabled={busy || deletingId !== null}>
                      {deletingId === event.eventId ? 'Eliminando…' : 'Eliminar'}
                    </button>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
      {error && status !== 'error' && <p className="notice notice--error" role="alert">{error}</p>}
    </main>
  )
}
