import { test, expect, type Page } from '@playwright/test'

const SCHOOL_ADMIN = { email: 'testuser1@vidyaconnect.local', password: process.env.SCHOOL_ADMIN_PASSWORD ?? '' }
const SUPER_ADMIN = { email: 'testuser1admin@vidyaconnect.local', password: process.env.SUPER_ADMIN_PASSWORD ?? '' }

async function login(page: Page, u: { email: string; password: string }) {
  await page.goto('/login')
  await page.locator('#email').fill(u.email)
  await page.locator('#password').fill(u.password)
  await page.getByRole('button', { name: 'Sign In to Portal' }).click()
  await page.waitForURL(/\/dashboard\//)
}

test.describe('Report widgets and navigation', () => {
  test.skip(!SCHOOL_ADMIN.password || !SUPER_ADMIN.password, 'Set both passwords')
  test.setTimeout(60_000)

  test('School Admin: Reports menu opens the page and all widgets show, with no sample badges', async ({ page }) => {
    await login(page, SCHOOL_ADMIN)
    await page.getByRole('link', { name: 'Reports', exact: true }).click()
    await expect(page).toHaveURL(/\/reports\/school-admin/)

    await expect(page.getByText('Avg announcement read')).toBeVisible()
    await expect(page.getByText('Consent response rate')).toBeVisible()
    await expect(page.getByText('Inactive accounts').first()).toBeVisible()
    await expect(page.getByText('Announcement reach (% read)')).toBeVisible()
    await expect(page.getByText('Consent form responses')).toBeVisible()
    await expect(page.getByText('Sample data')).toHaveCount(0)
  })

  test('Super Admin: System Reports menu opens the page and sample items stay labelled', async ({ page }) => {
    await login(page, SUPER_ADMIN)
    await page.getByRole('link', { name: 'System Reports', exact: true }).click()
    await expect(page).toHaveURL(/\/reports\/super-admin/)

    await expect(page.getByText('Total schools')).toBeVisible()
    await expect(page.getByText('Sample data').first()).toBeVisible()
  })
})
