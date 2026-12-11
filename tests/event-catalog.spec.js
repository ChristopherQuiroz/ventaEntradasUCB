import { expect, test } from '@playwright/test'

const events = [
  {
    eventId: 1,
    name: 'Concierto universitario',
    details: 'Música en vivo en el campus.',
    dateOfEvent: '2030-07-14T19:00:00Z',
    typeOfEvent: 'Música',
    priceForTicket: 30,
    totalOfParticipants: 100,
    amountSold: 20,
    imageUrl: 'assets/concierto.webp',
    imageAlt: 'photo_for_event_1',
  },
  {
    eventId: 2,
    name: 'Feria de tecnología',
    details: 'Proyectos e innovación.',
    dateOfEvent: '2030-08-03T15:00:00Z',
    typeOfEvent: 'Feria',
    priceForTicket: 0,
    totalOfParticipants: 80,
    amountSold: 0,
    imageUrl: 'assets/placeholder.webp',
    imageAlt: 'photo_for_event_2',
  },
]

const toApiEvent = (event) => ({
  event_id: event.eventId,
  name: event.name,
  details: event.details,
  date_of_event: event.dateOfEvent,
  type_of_event: event.typeOfEvent,
  price_for_ticket: event.priceForTicket,
  total_of_participants: event.totalOfParticipants,
  amount_sold: event.amountSold,
  seats_available: event.totalOfParticipants - event.amountSold,
  image_url: event.imageUrl,
  image_alt: event.imageAlt,
})

test('shows landing information and responsive event search and details', async ({ page }) => {
  await page.route('**/apiventosucb/eventos.php**', async (route) => {
    const url = new URL(route.request().url())
    const eventId = url.searchParams.get('event_id')
    const search = url.searchParams.get('search')?.toLowerCase() ?? ''
    const matches = events.filter((event) =>
      `${event.name} ${event.details}`.toLowerCase().includes(search),
    )
    const selected = eventId
      ? events.filter((event) => event.eventId === Number(eventId))
      : matches
    await route.fulfill({
      json: { success: true, total: selected.length, eventos: selected.map(toApiEvent) },
    })
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Eventos para descubrir y vivir en comunidad' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'La vida universitaria también se vive fuera del aula' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Encuentra tu próxima experiencia' })).toBeVisible()
  await expect(page).toHaveTitle('Eventos universitarios | Entradas UCB')
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Eventos universitarios | Entradas UCB')
  await expect(page.getByRole('heading', { name: 'Feria de tecnología' })).toBeVisible()
  await expect.poll(() => page.locator('.event-card__image').first().evaluate((image) => image.naturalWidth)).toBeGreaterThan(0)

  const eventGrid = page.locator('.event-grid')
  const columnCount = () =>
    eventGrid.evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(' ').length,
    )

  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(columnCount).toBe(1)
  await page.setViewportSize({ width: 800, height: 844 })
  await expect.poll(columnCount).toBe(2)
  await page.setViewportSize({ width: 1280, height: 844 })
  await expect.poll(columnCount).toBe(3)
  await page.setViewportSize({ width: 390, height: 844 })

  await page.getByLabel('Buscar eventos').fill('concierto')
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(page.getByRole('heading', { name: 'Concierto universitario' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Feria de tecnología' })).toHaveCount(0)

  await page.getByRole('link', { name: 'Concierto universitario' }).click()
  await expect(page).toHaveURL('/eventos/1')
  await expect(page.getByText('Música en vivo en el campus.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Agregar una entrada al carrito' })).toBeVisible()
})
