import { expect, test } from '@playwright/test'

const event = {
  eventId: 11,
  name: 'Muestra de cine',
  details: 'Cortometrajes estudiantiles.',
  dateOfEvent: '2030-09-10T18:00:00Z',
  typeOfEvent: 'Cultura',
  priceForTicket: 25,
  totalOfParticipants: 20,
  amountSold: 4,
}

test('signs in, updates the cart, and completes a demo checkout', async ({ page }) => {
  let quantity = 1
  let cartItems = [{
    eventId: event.eventId,
    name: event.name,
    dateOfEvent: event.dateOfEvent,
    typeOfEvent: event.typeOfEvent,
    priceForTicket: event.priceForTicket,
    quantity,
    available: 16,
    subtotal: event.priceForTicket * quantity,
  }]

  await page.route('**/apiventosucb/login.php', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        token: 'test-token',
        user: { user_id: 7, name: 'Ana', email: 'ana@example.com', user_type: 'attendee' },
      },
    })
  })
  await page.route('**/apiventosucb/carrito.php**', async (route) => {
    const method = route.request().method()
    if (method === 'POST') {
      quantity = JSON.parse(route.request().postData()).quantity
      cartItems = [{
        ...cartItems[0],
        quantity,
        subtotal: event.priceForTicket * quantity,
      }]
      await route.fulfill({ json: { success: true, message: 'Carrito actualizado' } })
      return
    }
    if (method === 'DELETE') {
      cartItems = []
      await route.fulfill({ json: { success: true } })
      return
    }
    if (method === 'GET') {
      await route.fulfill({
        json: {
          success: true,
          total: cartItems.length,
          carrito: cartItems.map((item) => ({
            cart_item_id: 101,
            event_id: item.eventId,
            event_name: item.name,
            date_of_event: item.dateOfEvent,
            price_for_ticket: item.priceForTicket,
            quantity: item.quantity,
          })),
        },
      })
      return
    }
    await route.fulfill({ status: 405, json: { success: false, message: 'Método no permitido' } })
  })
  await page.route('**/apiventosucb/eventos.php**', async (route) => {
    await route.fulfill({ json: { success: true, total: 1, eventos: [{
      event_id: event.eventId,
      name: event.name,
      details: event.details,
      date_of_event: event.dateOfEvent,
      type_of_event: event.typeOfEvent,
      price_for_ticket: event.priceForTicket,
      total_of_participants: event.totalOfParticipants,
      amount_sold: event.amountSold,
      seats_available: 16,
    }] } })
  })
  await page.route('**/apiventosucb/comprar.php', async (route) => {
    cartItems = []
    await route.fulfill({
      status: 201,
      json: {
        success: true,
        message: 'Compra académica registrada; no se procesó ningún pago',
        total: 1,
        ticket_ids: [91],
      },
    })
  })
  await page.route('**/apiventosucb/tickets.php', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        total: 1,
        tickets: [{
          ticket_id: 91,
          event_id: event.eventId,
          event_name: event.name,
          date_of_event: event.dateOfEvent,
          type_of_event: event.typeOfEvent,
          issued_at: '2030-06-01T10:00:00Z',
        }],
      },
    })
  })

  await page.goto('/carrito')
  await expect(page).toHaveURL('/login')
  await page.getByLabel('Correo electrónico').fill('ana@example.com')
  await page.getByLabel('Contraseña').fill('password-demo')
  await page.getByRole('button', { name: 'Ingresar' }).click()

  await expect(page).toHaveURL('/carrito')
  await expect(page.getByRole('heading', { name: event.name })).toBeVisible()
  await page.getByRole('button', { name: `Agregar una entrada de ${event.name}` }).click()
  await expect(page.getByText('Cantidad: 2')).toBeVisible()
  await page.getByRole('button', { name: 'Confirmar compra de demostración' }).click()

  await expect(page).toHaveURL('/mis-entradas')
  await expect(page.getByText('Se emitieron 1 entrada(s). Este checkout no realizó un cobro.')).toBeVisible()
  await expect(page.getByRole('heading', { name: event.name })).toBeVisible()
})
