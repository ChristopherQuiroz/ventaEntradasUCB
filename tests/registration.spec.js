import { expect, test } from '@playwright/test'

test('registers a guest and opens the event catalog', async ({ page }) => {
  await page.route('**/apiventosucb/register.php', async (route) => {
    const request = JSON.parse(route.request().postData())
    await route.fulfill({
      status: 201,
      json: {
        user: {
          user_id: 18,
          name: request.name,
          email: request.email,
          user_type: 'guest',
        },
      },
    })
  })
  await page.route('**/apiventosucb/login.php', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        token: 'new-user-token',
        user: { user_id: 18, name: 'Lucía Mendoza', email: 'lucia@example.com', user_type: 'guest' },
      },
    })
  })
  await page.route('**/apiventosucb/eventos.php**', async (route) => {
    await route.fulfill({ json: { success: true, total: 0, eventos: [] } })
  })

  await page.goto('/registro')
  await page.getByLabel('Nombre completo').fill('Lucía Mendoza')
  await page.getByLabel('Correo electrónico').fill('lucia@example.com')
  await page.getByLabel('Contraseña').fill('secure-password')
  await page.getByRole('button', { name: 'Registrarme' }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name: 'Mis entradas' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Perfil' })).toBeVisible()
  await expect(page.getByText('No encontramos eventos con esos criterios.')).toBeVisible()
  await page.getByRole('link', { name: 'Perfil' }).click()
  await expect(page).toHaveURL('/perfil')
  await expect(page.getByText('Lucía Mendoza')).toBeVisible()
})
