import { expect, test } from '@playwright/test'

test('mobile navigation opens and profile shows account details and logout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'entradas-ucb-session',
      JSON.stringify({
        token: 'profile-token',
        userId: 7,
        name: 'Ana Pérez',
        email: 'ana@example.com',
        role: 'attendee',
      }),
    )
  })
  await page.route('**/apiventosucb/verify.php', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        user: {
          user_id: 7,
          name: 'Ana Pérez',
          email: 'ana@example.com',
          user_type: 'attendee',
          cell_phone: '70012345',
          region: 'La Paz',
        },
      },
    })
  })
  await page.route('**/apiventosucb/logout.php', async (route) => {
    await route.fulfill({ json: { success: true, message: 'Sesión cerrada' } })
  })

  await page.goto('/perfil')
  const menuButton = page.getByRole('button', { name: 'Abrir menú de navegación' })
  const navigation = page.getByRole('navigation', { name: 'Navegación principal' })

  await expect(menuButton).toBeVisible()
  await expect(navigation).toBeHidden()
  await menuButton.click()
  await expect(navigation.getByRole('link', { name: 'Eventos' })).toBeVisible()
  await expect(navigation.getByRole('link', { name: 'Carrito' })).toBeVisible()
  await expect(navigation.getByRole('link', { name: 'Mis entradas' })).toBeVisible()
  await expect(navigation.getByRole('link', { name: 'Perfil' })).toBeVisible()
  await expect(navigation.getByRole('button', { name: 'Cerrar sesión' })).toHaveCount(0)

  await expect(page.getByText('Ana Pérez')).toBeVisible()
  await expect(page.getByText('ana@example.com')).toBeVisible()
  await expect(page.getByText('70012345')).toBeVisible()
  await expect(page.getByText('La Paz')).toBeVisible()
  await expect(page.getByText('Invitado')).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()

  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
  expect(await page.evaluate(() => window.localStorage.getItem('entradas-ucb-session'))).toBeNull()
})
