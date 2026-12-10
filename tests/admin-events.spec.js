import { expect, test } from '@playwright/test'

test.use({ timezoneId: 'America/La_Paz' })

function toDatabaseDate(isoDate) {
  return isoDate.replace('T', ' ').replace(/\.\d{3}Z$/, '')
}

test('admin can create, edit and delete an event without shifting its local date', async ({ page }) => {
  const events = []
  let nextEventId = 4
  await page.addInitScript(() => {
    localStorage.setItem('entradas-ucb-session', JSON.stringify({
      token: 'admin-token',
      userId: 1,
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
    }))
  })
  await page.route('**/apiventosucb/verify.php', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        user: { user_id: 1, name: 'Admin', email: 'admin@example.com', user_type: 'admin' },
      },
    })
  })
  await page.route('**/apiventosucb/admin/eventos.php**', async (route) => {
    const method = route.request().method()

    if (method === 'POST') {
      const request = JSON.parse(route.request().postData())
      events.push({
        event_id: nextEventId++,
        name: request.name,
        details: request.details,
        date_of_event: toDatabaseDate(request.date_of_event),
        type_of_event: request.type_of_event,
        price_for_ticket: request.price_for_ticket,
        total_of_participants: request.total_of_participants,
        amount_sold: 0,
        seats_available: request.total_of_participants,
      })
      await route.fulfill({ status: 201, json: { success: true, event_id: events[0].event_id } })
      return
    }

    if (method === 'PUT') {
      const eventId = Number(new URL(route.request().url()).searchParams.get('event_id'))
      const request = JSON.parse(route.request().postData())
      const event = events.find((item) => item.event_id === eventId)
      Object.assign(event, {
        name: request.name,
        details: request.details,
        date_of_event: toDatabaseDate(request.date_of_event),
        type_of_event: request.type_of_event,
        price_for_ticket: request.price_for_ticket,
        total_of_participants: request.total_of_participants,
        seats_available: request.total_of_participants - event.amount_sold,
      })
      await route.fulfill({ json: { success: true } })
      return
    }

    if (method === 'DELETE') {
      const eventId = Number(new URL(route.request().url()).searchParams.get('event_id'))
      events.splice(events.findIndex((item) => item.event_id === eventId), 1)
      await route.fulfill({ json: { success: true } })
      return
    }

    await route.fulfill({ json: { success: true, eventos: events, total: events.length } })
  })

  page.on('dialog', (dialog) => dialog.accept())
  await page.goto('/admin/eventos')
  await expect(page.getByRole('heading', { name: 'Administrar eventos' })).toBeVisible()
  await page.getByLabel('Nombre', { exact: true }).fill('Debate abierto')
  await page.getByLabel('Descripción').fill('Encuentro de debate universitario.')
  await page.getByLabel('Fecha y hora').fill('2030-11-20T17:00')
  await page.getByLabel('Categoría').fill('Académico')
  await page.getByLabel('Precio (BOB)').fill('10')
  await page.getByLabel('Aforo total (cupos)').fill('50')
  await page.getByRole('button', { name: 'Crear evento' }).click()

  await expect(page.getByRole('heading', { name: 'Debate abierto' })).toBeVisible()
  await expect(page.getByText('Vendidas: 0 / 50')).toBeVisible()
  await expect(page.getByText('El evento se creó correctamente.')).toBeVisible()

  await page.getByRole('button', { name: 'Editar' }).click()
  await expect(page.getByLabel('Fecha y hora')).toHaveValue('2030-11-20T17:00')
  await page.getByLabel('Aforo total (cupos)').fill('75')
  await page.getByLabel('Fecha y hora').fill('2030-11-21T18:30')
  const expectedIsoDate = await page.evaluate(() => new Date('2030-11-21T18:30').toISOString())
  await page.getByRole('button', { name: 'Guardar cambios' }).click()

  await expect(page.getByText('Vendidas: 0 / 75')).toBeVisible()
  await expect(page.getByText('El evento se actualizó correctamente.')).toBeVisible()
  expect(events[0].date_of_event).toBe(toDatabaseDate(expectedIsoDate))

  await page.getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByText('No hay eventos registrados.')).toBeVisible()
  await expect(page.getByText('El evento se eliminó correctamente.')).toBeVisible()
})
