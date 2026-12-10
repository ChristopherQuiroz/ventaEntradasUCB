import { expect, test } from '@playwright/test'

test('shows inline login validation and avoids native browser prompts', async ({ page }) => {
  let loginRequests = 0
  await page.route('**/apiventosucb/login.php', async (route) => {
    loginRequests += 1
    await route.fulfill({
      status: 401,
      json: { success: false, message: 'Correo o contraseña incorrectos' },
    })
  })

  await page.goto('/login')
  const email = page.getByLabel('Correo electrónico')
  const password = page.getByLabel('Contraseña')

  await email.fill('correo-invalido')
  await page.getByRole('button', { name: 'Ingresar' }).click()

  await expect(page.getByText('Escribe un correo electrónico válido.')).toBeVisible()
  await expect(page.getByText('Ingresa tu contraseña.')).toBeVisible()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(password).toHaveAttribute('aria-invalid', 'true')
  expect(loginRequests).toBe(0)

  await email.fill('ana@example.com')
  await password.fill('wrong-password')
  await page.getByRole('button', { name: 'Ingresar' }).click()

  await expect(page.getByText('Escribe un correo electrónico válido.')).toHaveCount(0)
  await expect(page.getByText('Ingresa tu contraseña.')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveText('Correo o contraseña incorrectos')
  expect(loginRequests).toBe(1)
})

test('shows inline registration validation before calling the API', async ({ page }) => {
  let registrationRequests = 0
  await page.route('**/apiventosucb/register.php', async (route) => {
    registrationRequests += 1
    await route.fulfill({ status: 201, json: { success: true } })
  })

  await page.goto('/registro')
  await page.getByRole('button', { name: 'Registrarme' }).click()

  await expect(page.getByText('El nombre debe tener al menos 2 caracteres.')).toBeVisible()
  await expect(page.getByText('Ingresa tu correo electrónico.')).toBeVisible()
  await expect(page.getByText('Ingresa tu contraseña.')).toBeVisible()
  await expect(page.getByLabel('Nombre completo')).toHaveAttribute('aria-invalid', 'true')
  expect(registrationRequests).toBe(0)

  await page.getByLabel('Nombre completo').fill('A')
  await page.getByLabel('Correo electrónico').fill('correo-invalido')
  await page.getByLabel('Contraseña').fill('corta')
  await page.getByRole('button', { name: 'Registrarme' }).click()
  await expect(page.getByText('El nombre debe tener al menos 2 caracteres.')).toBeVisible()
  await expect(page.getByText('Escribe un correo electrónico válido.')).toBeVisible()
  await expect(page.getByText('La contraseña debe tener al menos 8 caracteres.')).toBeVisible()
  expect(registrationRequests).toBe(0)
})
