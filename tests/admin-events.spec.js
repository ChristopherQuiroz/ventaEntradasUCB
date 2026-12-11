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
  await expect(page.getByRole('img', { name: 'photo_for_event_4' })).toBeVisible()
  await expect(page.getByText('Vendidas: 0 / 50')).toBeVisible()
  await expect(page.getByText('El evento se creó correctamente.')).toBeVisible()

  await page.getByRole('button', { name: 'Editar' }).click()
  await expect(page.getByLabel('Fecha y hora')).toHaveValue('2030-11-20T17:00')
  await page.getByLabel('Aforo total (cupos)').fill('75')
  await page.getByLabel('Fecha y hora').fill('2030-11-21T18:30')
  const expectedIsoDate = await page.evaluate(() => new Date('2030-11-21T18:30').toISOString())
  await page.getByRole('button', { name: 'Guardar cambios' }).click()

  await expect(page.getByText('Vendidas: 0 / 75')).toBeVisible()
  await expect(page.getByText('Se han guardado los cambios.')).toBeVisible()
  await expect(page.locator('.admin-form-section')).toContainText('Se han guardado los cambios.')
  expect(events[0].date_of_event).toBe(toDatabaseDate(expectedIsoDate))

  await page.getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByText('No hay eventos registrados.')).toBeVisible()
  await expect(page.getByText('El evento se eliminó correctamente.')).toBeVisible()
})

test('admin can upload and replace an event image', async ({ page }) => {
  let event = null
  let uploadRequests = 0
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
    const request = route.request()
    const method = request.method()
    if (method === 'POST') {
      expect(request.headers()['content-type']).toContain('multipart/form-data')
      uploadRequests += 1
      if (new URL(request.url()).searchParams.has('event_id')) {
        event.image_url = 'assets/hackathon.webp'
        event.image_alt = 'photo_for_event_14'
        await route.fulfill({ json: { success: true } })
        return
      }
      event = {
        event_id: 14,
        name: 'Conferencia de tecnología',
        details: 'Charla universitaria.',
        date_of_event: '2030-11-20 17:00:00',
        type_of_event: 'Académico',
        price_for_ticket: 10,
        total_of_participants: 50,
        amount_sold: 0,
        seats_available: 50,
        image_url: 'assets/concierto.webp',
        image_alt: 'photo_for_event_14',
      }
      await route.fulfill({ status: 201, json: { success: true, event_id: 14 } })
      return
    }
    if (method === 'DELETE') {
      event = null
      await route.fulfill({ json: { success: true } })
      return
    }
    await route.fulfill({ json: { success: true, eventos: event ? [event] : [], total: event ? 1 : 0 } })
  })

  await page.goto('/admin/eventos')
  await page.getByLabel('Nombre', { exact: true }).fill('Conferencia de tecnología')
  await page.getByLabel('Descripción').fill('Charla universitaria.')
  await page.getByLabel('Fecha y hora').fill('2030-11-20T17:00')
  await page.getByLabel('Categoría').fill('Académico')
  await page.getByLabel('Precio (BOB)').fill('10')
  await page.getByLabel('Aforo total (cupos)').fill('50')
  await page.getByLabel('Imagen del evento (opcional)').setInputFiles('src/Frontend/assets/concierto.webp')
  await expect(page.locator('.admin-event-image-preview')).toBeVisible()
  await page.getByRole('button', { name: 'Crear evento' }).click()

  await expect(page.getByRole('img', { name: 'photo_for_event_14' })).toBeVisible()
  await expect(page.locator('.admin-event-card__image')).toHaveAttribute('src', /concierto/)
  await page.getByRole('button', { name: 'Editar' }).click()
  await page.getByLabel('Imagen del evento (opcional)').setInputFiles('src/Frontend/assets/hackathon.webp')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()

  await expect(page.getByRole('img', { name: 'photo_for_event_14' })).toBeVisible()
  await expect(page.locator('.admin-event-card__image')).toHaveAttribute('src', /hackathon/)
  await expect(page.locator('.admin-form-section')).toContainText('Se han guardado los cambios.')
  expect(uploadRequests).toBe(2)
})
