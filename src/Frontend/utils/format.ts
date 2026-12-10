const bolivianCurrency = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
})

const bolivianDate = new Intl.DateTimeFormat('es-BO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatPrice(amount: number | string): string {
  return bolivianCurrency.format(Number(amount))
}

export function parseEventDate(date: string | Date): Date {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(date)) {
    return new Date(`${date.replace(' ', 'T')}Z`)
  }
  return new Date(date)
}

export function formatEventDate(date: string | Date): string {
  return bolivianDate.format(parseEventDate(date))
}
