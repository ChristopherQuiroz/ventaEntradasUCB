import { expect, test } from '@playwright/test'

test('guest sessions cannot open the administration route', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('entradas-ucb-session', JSON.stringify({
      token: 'guest-token',
      userId: 7,
      name: 'Invitado',
      email: 'guest@example.com',
      role: 'guest',
    }))
  })
  await page.route('**/apiventosucb/verify.php', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        user: { user_id: 7, name: 'Invitado', email: 'guest@example.com', user_type: 'guest' },
      },
    })
  })
  await page.route('**/apiventosucb/eventos.php**', async (route) => {
    await route.fulfill({ json: { success: true, total: 0, eventos: [] } })
  })

  await page.goto('/admin/eventos')

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Eventos para descubrir y vivir en comunidad' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Administrar eventos' })).toHaveCount(0)

  await page.goto('/admin/usuarios')
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Eventos para descubrir y vivir en comunidad' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Administrar usuarios' })).toHaveCount(0)
})
