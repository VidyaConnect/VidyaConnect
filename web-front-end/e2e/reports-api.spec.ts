import { test, expect, type APIRequestContext } from '@playwright/test'

const WEB = 'http://localhost:3000'
const API = process.env.REPORT_API_URL ?? 'http://localhost:3008'

const SCHOOL_ADMIN = { email: 'testuser1@vidyaconnect.local', password: process.env.SCHOOL_ADMIN_PASSWORD ?? '' }
const SUPER_ADMIN = { email: 'testuser1admin@vidyaconnect.local', password: process.env.SUPER_ADMIN_PASSWORD ?? '' }

let schoolAdminToken = ''
let superAdminToken = ''

async function loginToken(browser: import('@playwright/test').Browser, u: { email: string; password: string }) {
  const page = await browser.newPage()
  await page.goto(`${WEB}/login`)
  await page.locator('#email').fill(u.email)
  await page.locator('#password').fill(u.password)
  await page.getByRole('button', { name: 'Sign In to Portal' }).click()
  await page.waitForURL(/\/dashboard\//)
  const token = await page.evaluate(() => localStorage.getItem('accessToken'))
  await page.close()
  if (!token) throw new Error('No accessToken after login')
  return token
}

const auth = (t: string) => ({ Authorization: `Bearer ${t}` })
const get = (r: APIRequestContext, path: string, token?: string) =>
  r.get(`${API}${path}`, { headers: token ? auth(token) : {} })

test.describe('Reports API', () => {
  test.skip(!SCHOOL_ADMIN.password || !SUPER_ADMIN.password, 'Set SCHOOL_ADMIN_PASSWORD and SUPER_ADMIN_PASSWORD')
  test.setTimeout(60_000)

  test.beforeAll(async ({ browser }) => {
    schoolAdminToken = await loginToken(browser, SCHOOL_ADMIN)
    superAdminToken = await loginToken(browser, SUPER_ADMIN)
  })

  const schoolPaths = [
    '/reports/school-admin/attendance?days=30',
    '/reports/school-admin/accounts',
    '/reports/school-admin/consent',
    '/reports/school-admin/announcements',
  ]

  test('every report endpoint rejects a missing token (401)', async ({ request }) => {
    for (const p of [...schoolPaths, '/reports/super-admin/summary']) {
      expect((await get(request, p)).status(), p).toBe(401)
    }
  })

  test('a garbage token is rejected (401)', async ({ request }) => {
    expect((await get(request, schoolPaths[0], 'not-a-real-token')).status()).toBe(401)
  })

  test('School Admin cannot read the Super Admin report (403)', async ({ request }) => {
    expect((await get(request, '/reports/super-admin/summary', schoolAdminToken)).status()).toBe(403)
  })

  test('Super Admin cannot read School Admin reports (403)', async ({ request }) => {
    for (const p of schoolPaths) {
      expect((await get(request, p, superAdminToken)).status(), p).toBe(403)
    }
  })

  test('invalid days value is rejected (400)', async ({ request }) => {
    const res = await get(request, '/reports/school-admin/attendance?days=5', schoolAdminToken)
    expect(res.status()).toBe(400)
  })

  test('attendance report returns the expected shape (200)', async ({ request }) => {
    const res = await get(request, '/reports/school-admin/attendance?days=30', schoolAdminToken)
    expect(res.status()).toBe(200)
    const body = await res.json()
    for (const key of ['classes', 'daily', 'classComparison', 'studentsBelow80', 'statusSplit']) {
      expect(body, key).toHaveProperty(key)
    }
  })

  test('school id in the query string is ignored (tenant isolation)', async ({ request }) => {
    const plain = await (await get(request, '/reports/school-admin/attendance?days=30', schoolAdminToken)).json()
    const forged = await (await get(request, '/reports/school-admin/attendance?days=30&schoolId=EVIL', schoolAdminToken)).json()
    expect(forged).toEqual(plain)
  })

  test('accounts, consent and announcements return their fields (200)', async ({ request }) => {
    const accounts = await (await get(request, '/reports/school-admin/accounts', schoolAdminToken)).json()
    expect(accounts).toHaveProperty('inactiveAccounts')
    const consent = await (await get(request, '/reports/school-admin/consent', schoolAdminToken)).json()
    expect(consent).toHaveProperty('forms')
    const ann = await (await get(request, '/reports/school-admin/announcements', schoolAdminToken)).json()
    expect(ann).toHaveProperty('announcements')
  })

  test('Super Admin summary is consistent (200)', async ({ request }) => {
    const res = await get(request, '/reports/super-admin/summary', superAdminToken)
    expect(res.status()).toBe(200)
    const body = await res.json()
    const sum = body.usersByRole.reduce((s: number, r: { count: number }) => s + r.count, 0)
    expect(body.totalUsers).toBe(sum)
    expect(body).toHaveProperty('schoolsByStatus')
  })
})
