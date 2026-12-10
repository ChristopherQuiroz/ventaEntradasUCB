import { expect, test } from '@playwright/test'

test('admin can list users, change a guest role and cannot change their own role', async ({ page }) => {
  const users = [
    {
      user_id: 1,
      name: 'Admin Actual',
      email: 'admin@example.com',
      user_type: 'admin',
      cell_phone: null,
      region: null,
      created_at: '2026-01-01 10:00:00',
    },
    {
      user_id: 2,
      name: 'Ana Invitada',
      email: 'ana@example.com',
      user_type: 'guest',
      cell_phone: null,
      region: null,
      created_at: '2026-01-02 10:00:00',
    },
  ]
  let updatedRole = null

  await page.addInitScript(() => {
    localStorage.setItem('entradas-ucb-session', JSON.stringify({
      token: 'admin-token',
      userId: 1,
      name: 'Admin Actual',
      email: 'admin@example.com',
      role: 'admin',
    }))
  })
  await page.route('**/apiventosucb/verify.php', async (route) => {
    await route.fulfill({
      json: {
        success: true,
        user: { user_id: 1, name: 'Admin Actual', email: 'admin@example.com', user_type: 'admin' },
      },
    })
  })
  await page.route('**/apiventosucb/admin/usuarios.php**', async (route) => {
    expect(route.request().headers().authorization).toBe('Bearer admin-token')
    if (route.request().method() === 'PUT') {
      const request = JSON.parse(route.request().postData())
      const userId = Number(new URL(route.request().url()).searchParams.get('user_id'))
      const target = users.find((account) => account.user_id === userId)
      target.user_type = request.role
      updatedRole = request.role
      await route.fulfill({ json: { success: true, message: 'Rol de usuario actualizado' } })
      return
    }

    await route.fulfill({ json: { success: true, usuarios: users, total: users.length } })
  })

  await page.goto('/admin/usuarios')
  await expect(page.getByRole('heading', { name: 'Administrar usuarios' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ana Invitada' })).toBeVisible()
  await expect(page.getByLabel('Rol de Admin Actual')).toBeDisabled()

  await page.getByLabel('Rol de Ana Invitada').selectOption('admin')
  await page.getByRole('button', { name: 'Actualizar rol de Ana Invitada' }).click()

  await expect(page.getByText('El rol de Ana Invitada se actualizó a administrador.')).toBeVisible()
  const updatedUser = page.locator('.admin-users-list__item').filter({
    has: page.getByRole('heading', { name: 'Ana Invitada' }),
  })
  await expect(updatedUser.getByText('Rol actual: Administrador')).toBeVisible()
  expect(updatedRole).toBe('admin')
})
