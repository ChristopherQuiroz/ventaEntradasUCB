import type { EventFormValues } from '../types/events.ts'

export type FormErrors = Record<string, string>

export function validateEmail(value: string): string {
  const email = value.trim()
  if (!email) return 'Ingresa tu correo electrónico.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Escribe un correo electrónico válido.'
  }
  return ''
}

export function validateRegistrationName(value: string): string {
  if (value.trim().length < 2) return 'El nombre debe tener al menos 2 caracteres.'
  if (value.trim().length > 120) return 'El nombre no puede superar los 120 caracteres.'
  return ''
}

export function validatePassword(value: string, minimumLength = 1): string {
  if (!value) return 'Ingresa tu contraseña.'
  if (value.length < minimumLength) {
    return `La contraseña debe tener al menos ${minimumLength} caracteres.`
  }
  return ''
}

export function validateEventForm(form: EventFormValues, minimumCapacity = 1): FormErrors {
  const errors: FormErrors = {}
  if (form.name.trim().length < 3) errors.name = 'El nombre del evento debe tener al menos 3 caracteres.'
  if (form.name.trim().length > 160) errors.name = 'El nombre no puede superar los 160 caracteres.'
  if (form.typeOfEvent.trim().length < 2) errors.typeOfEvent = 'La categoría debe tener al menos 2 caracteres.'

  const date = new Date(form.dateOfEvent)
  if (!form.dateOfEvent || Number.isNaN(date.getTime())) {
    errors.dateOfEvent = 'Ingresa una fecha válida.'
  } else if (date.getTime() <= Date.now()) {
    errors.dateOfEvent = 'La fecha del evento debe ser futura.'
  }

  const price = Number(form.priceForTicket)
  if (form.priceForTicket === '' || !Number.isFinite(price) || price < 0) {
    errors.priceForTicket = 'Ingresa un precio igual o mayor a 0.'
  }

  const capacity = Number(form.totalOfParticipants)
  if (!Number.isInteger(capacity) || capacity < minimumCapacity) {
    errors.totalOfParticipants = `El aforo debe ser un número entero de al menos ${minimumCapacity}.`
  }
  return errors
}
