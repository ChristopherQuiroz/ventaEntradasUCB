export interface ApiEnvelope {
  success?: boolean
  message?: string
  [key: string]: unknown
}

export interface ApiEvent {
  event_id: number | string
  name: string
  details?: string | null
  date_of_event: string
  type_of_event: string
  price_for_ticket: number | string
  total_of_participants: number | string
  image_url?: string | null
  image_alt?: string | null
  amount_sold?: number | string
  seats_available?: number | string
}

export interface ApiTicket {
  ticket_id: number | string
  event_id: number | string
  event_name: string
  date_of_event: string
  type_of_event: string
  issued_at: string
}

export interface ApiCartItem {
  cart_item_id: number | string
  event_id: number | string
  event_name: string
  date_of_event: string
  price_for_ticket: number | string
  quantity: number | string
}
