import type {
  ApiCartItem,
  ApiEnvelope,
  ApiEvent,
  ApiTicket,
} from '../types/api.ts'
import type {
  ApiUser,
  Credentials,
  ManagedUser,
  RegistrationForm,
  Session,
  User,
  UserRole,
} from '../types/auth.ts'
import type {
  CartItem,
  CartResult,
  EventPayload,
  EventRecord,
  TicketRecord,
} from '../types/events.ts'
import concertImage from '../assets/concierto.webp'
import festivalImage from '../assets/festival_cultural.jpg'
import hackathonImage from '../assets/hackathon.webp'
import placeholderImage from '../assets/placeholder.webp'
import workshopImage from '../assets/taller ia.jpg'

const apiBaseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost/apiventosucb'
const bundledEventImages: Record<string, string> = {
  'assets/concierto.webp': concertImage,
  'assets/festival_cultural.jpg': festivalImage,
  'assets/hackathon.webp': hackathonImage,
  'assets/placeholder.webp': placeholderImage,
  'assets/taller ia.jpg': workshopImage,
}

export function getEventImageSource(imageUrl: string): string {
  const bundledImage = bundledEventImages[imageUrl]
  if (bundledImage) return bundledImage
  return `${apiBaseUrl.replace(/\/+$/, '')}/${imageUrl.replace(/^\/+/, '')}`
}

interface ApiRequestOptions extends RequestInit {
  token?: string
}

export class ApiRequestError extends Error {
  readonly status: number
  readonly details?: string

  constructor(message: string, status: number, details?: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.details = details
  }
}

async function apiRequest<T extends ApiEnvelope>(
  path: string,
  { token, ...options }: ApiRequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers)

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers })
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    const text = await response.text()
    throw new ApiRequestError(
      response.ok
        ? 'La API devolvió una respuesta que no es JSON.'
        : 'No se pudo completar la solicitud al servidor.',
      response.status,
      text.slice(0, 500),
    )
  }

  const body = await response.json() as T
  if (!response.ok || body.success === false) {
    throw new ApiRequestError(
      body.message ?? 'La solicitud no pudo completarse.',
      response.status,
    )
  }
  return body
}

function mapEvent(event: ApiEvent): EventRecord {
  return {
    eventId: Number(event.event_id),
    name: event.name,
    details: event.details ?? '',
    dateOfEvent: event.date_of_event,
    typeOfEvent: event.type_of_event,
    priceForTicket: Number(event.price_for_ticket),
    totalOfParticipants: Number(event.total_of_participants),
    imageUrl: event.image_url ?? 'assets/placeholder.webp',
    imageAlt: event.image_alt ?? `photo_for_event_${event.event_id}`,
    amountSold: Number(event.amount_sold ?? 0),
    available: Number(event.seats_available ?? 0),
  }
}

function mapUser(user: ApiUser): User {
  return {
    userId: Number(user.user_id),
    name: user.name,
    email: user.email,
    role: user.user_type === 'admin' ? 'admin' : 'guest',
    cellPhone: user.cell_phone ?? '',
    region: user.region ?? '',
  }
}

function mapSession(result: ApiEnvelope & { token: string; user: ApiUser }): Session {
  return { token: result.token, ...mapUser(result.user) }
}

function mapEventPayload(event: EventPayload): Record<string, string | number> {
  return {
    name: event.name,
    details: event.details,
    date_of_event: event.dateOfEvent,
    type_of_event: event.typeOfEvent,
    price_for_ticket: event.priceForTicket,
    total_of_participants: event.totalOfParticipants,
  }
}

interface EventsResponse extends ApiEnvelope {
  eventos: ApiEvent[]
}

interface SessionResponse extends ApiEnvelope {
  token: string
  user: ApiUser
}

interface AdminUsersResponse extends ApiEnvelope {
  usuarios: Array<ApiUser & { created_at: string }>
}

function mapManagedUser(user: ApiUser & { created_at: string }): ManagedUser {
  return { ...mapUser(user), createdAt: user.created_at }
}

export async function getEvents(query = ''): Promise<{ events: EventRecord[] }> {
  const params = new URLSearchParams()
  if (query.trim()) params.set('search', query.trim())
  const result = await apiRequest<EventsResponse>(
    `/eventos.php${params.size ? `?${params.toString()}` : ''}`,
  )
  return { events: result.eventos.map(mapEvent) }
}

export async function getEvent(eventId: string | undefined): Promise<{ event: EventRecord }> {
  if (!eventId || !/^\d+$/.test(eventId)) {
    throw new Error('El identificador del evento no es válido.')
  }
  const params = new URLSearchParams({ event_id: eventId })
  const result = await apiRequest<EventsResponse>(`/eventos.php?${params.toString()}`)
  const event = result.eventos[0]
  if (!event) throw new Error('No se encontró el evento solicitado.')
  return { event: mapEvent(event) }
}

export async function login(credentials: Credentials): Promise<Session> {
  const result = await apiRequest<SessionResponse>('/login.php', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
  return mapSession(result)
}

export async function register(profile: RegistrationForm): Promise<Session> {
  await apiRequest<ApiEnvelope>('/register.php', {
    method: 'POST',
    body: JSON.stringify({
      name: profile.name,
      email: profile.email,
      password: profile.password,
      cell_phone: profile.cellPhone,
      region: profile.region,
    }),
  })
  return login({ email: profile.email, password: profile.password })
}

export async function verifySession(token: string): Promise<{ user: User }> {
  const result = await apiRequest<ApiEnvelope & { user: ApiUser }>('/verify.php', { token })
  return { user: mapUser(result.user) }
}

interface ApiCartResponse extends ApiEnvelope {
  carrito: ApiCartItem[]
}

export async function getCart(token: string): Promise<CartResult> {
  const [cartResult, eventsResult] = await Promise.all([
    apiRequest<ApiCartResponse>('/carrito.php', { token }),
    getEvents(),
  ])
  const eventsById = new Map(eventsResult.events.map((event) => [event.eventId, event]))
  const items: CartItem[] = cartResult.carrito.map((item) => {
    const eventId = Number(item.event_id)
    const event = eventsById.get(eventId)
    const priceForTicket = event?.priceForTicket ?? Number(item.price_for_ticket)
    const quantity = Number(item.quantity)
    return {
      cartItemId: Number(item.cart_item_id),
      eventId,
      name: item.event_name,
      dateOfEvent: item.date_of_event,
      typeOfEvent: event?.typeOfEvent ?? '',
      priceForTicket,
      quantity,
      available: event?.available ?? quantity,
      subtotal: priceForTicket * quantity,
    }
  })
  return { items, total: items.reduce((sum, item) => sum + item.subtotal, 0) }
}

export async function addCartItem(token: string, eventId: number, quantity = 1): Promise<void> {
  const cart = await getCart(token)
  const currentItem = cart.items.find((item) => item.eventId === eventId)
  await updateCartItem(token, eventId, (currentItem?.quantity ?? 0) + quantity)
}

export async function updateCartItem(token: string, eventId: number, quantity: number): Promise<void> {
  await apiRequest<ApiEnvelope>('/carrito.php', {
    method: 'POST',
    token,
    body: JSON.stringify({ event_id: eventId, quantity }),
  })
}

export async function removeCartItem(token: string, cartItemId: number): Promise<void> {
  const params = new URLSearchParams({ cart_item_id: String(cartItemId) })
  await apiRequest<ApiEnvelope>(`/carrito.php?${params.toString()}`, { method: 'DELETE', token })
}

interface CheckoutResponse extends ApiEnvelope {
  ticket_ids: Array<number | string>
}

export async function checkout(token: string): Promise<{ tickets: Array<{ ticketId: number }> }> {
  const result = await apiRequest<CheckoutResponse>('/comprar.php', { method: 'POST', token })
  return { tickets: result.ticket_ids.map((ticketId) => ({ ticketId: Number(ticketId) })) }
}

interface TicketsResponse extends ApiEnvelope {
  tickets: ApiTicket[]
}

export async function getMyTickets(token: string): Promise<{ tickets: TicketRecord[] }> {
  const result = await apiRequest<TicketsResponse>('/tickets.php', { token })
  return {
    tickets: result.tickets.map((ticket) => ({
      ticketId: Number(ticket.ticket_id),
      eventId: Number(ticket.event_id),
      eventName: ticket.event_name,
      dateOfEvent: ticket.date_of_event,
      typeOfEvent: ticket.type_of_event,
      issuedAt: ticket.issued_at,
    })),
  }
}

export async function getAdminEvents(token: string): Promise<{ events: EventRecord[] }> {
  const result = await apiRequest<EventsResponse>('/admin/eventos.php', { token })
  return { events: result.eventos.map(mapEvent) }
}

export async function getAdminUsers(token: string): Promise<{ users: ManagedUser[] }> {
  const result = await apiRequest<AdminUsersResponse>('/admin/usuarios.php', { token })
  return { users: result.usuarios.map(mapManagedUser) }
}

export async function updateUserRole(token: string, userId: number, role: UserRole): Promise<void> {
  const params = new URLSearchParams({ user_id: String(userId) })
  await apiRequest<ApiEnvelope>(`/admin/usuarios.php?${params.toString()}`, {
    method: 'PUT',
    token,
    body: JSON.stringify({ role }),
  })
}

export async function createEvent(
  token: string,
  event: EventPayload,
  image?: File,
): Promise<{ eventId: number }> {
  const body = image ? toEventFormData(event, image) : JSON.stringify(mapEventPayload(event))
  const result = await apiRequest<ApiEnvelope & { event_id: number | string }>('/admin/eventos.php', {
    method: 'POST',
    token,
    body,
  })
  return { eventId: Number(result.event_id) }
}

function toEventFormData(event: EventPayload, image: File): FormData {
  const formData = new FormData()
  Object.entries(mapEventPayload(event)).forEach(([key, value]) => formData.append(key, String(value)))
  formData.append('image', image)
  return formData
}

export async function updateEvent(
  token: string,
  eventId: number,
  event: EventPayload,
  image?: File,
): Promise<void> {
  const params = new URLSearchParams({ event_id: String(eventId) })
  await apiRequest<ApiEnvelope>(`/admin/eventos.php?${params.toString()}`, {
    method: image ? 'POST' : 'PUT',
    token,
    body: image ? toEventFormData(event, image) : JSON.stringify(mapEventPayload(event)),
  })
}

export async function deleteEvent(token: string, eventId: number): Promise<void> {
  const params = new URLSearchParams({ event_id: String(eventId) })
  await apiRequest<ApiEnvelope>(`/admin/eventos.php?${params.toString()}`, {
    method: 'DELETE',
    token,
  })
}

export async function revokeSession(token: string): Promise<void> {
  await apiRequest<ApiEnvelope>('/logout.php', { method: 'POST', token })
}
