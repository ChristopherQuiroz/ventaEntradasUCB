export interface EventRecord {
  eventId: number
  name: string
  details: string
  dateOfEvent: string
  typeOfEvent: string
  priceForTicket: number
  totalOfParticipants: number
  imageUrl: string
  imageAlt: string
  amountSold: number
  available: number
}

export interface EventPayload {
  name: string
  details: string
  dateOfEvent: string
  typeOfEvent: string
  priceForTicket: number
  totalOfParticipants: number
}

export interface EventFormValues {
  name: string
  details: string
  dateOfEvent: string
  typeOfEvent: string
  priceForTicket: string
  totalOfParticipants: string
}

export interface CartItem {
  cartItemId: number
  eventId: number
  name: string
  dateOfEvent: string
  typeOfEvent: string
  priceForTicket: number
  quantity: number
  available: number
  subtotal: number
}

export interface CartResult {
  items: CartItem[]
  total: number
}

export interface TicketRecord {
  ticketId: number
  eventId: number
  eventName: string
  dateOfEvent: string
  typeOfEvent: string
  issuedAt: string
}
