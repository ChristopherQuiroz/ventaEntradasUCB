import { expect, test } from '@playwright/test'

test('shows a 404 page for an unknown route and links back to the catalog', async ({ page }) => {
  await page.goto('/pagina-inexistente')

  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
  await expect(page.getByText('404')).toBeVisible()
  await page.getByRole('link', { name: 'Volver al inicio' }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Eventos para descubrir y vivir en comunidad' })).toBeVisible()
})
