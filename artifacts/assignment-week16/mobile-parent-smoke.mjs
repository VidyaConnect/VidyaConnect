import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const output = path.dirname(fileURLToPath(import.meta.url));
const baseUrl = process.env.MOBILE_URL || 'http://localhost:8081';
const email = process.env.PARENT_EMAIL;
const password = process.env.PARENT_PASSWORD;
if (!email || !password) throw new Error('Set PARENT_EMAIL and PARENT_PASSWORD before running this smoke test.');

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('requestfailed', (request) => {
  if (request.url().includes('/auth/login')) console.log(`Mobile login request failed: ${request.failure()?.errorText}`);
});
page.on('response', (response) => {
  const url = new URL(response.url());
  if (/\/auth\/login|\/assignments\/parent|\/children-classes/.test(url.pathname)) {
    console.log(`Mobile API status: ${response.status()} ${url.pathname}`);
  }
});

try {
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.getByPlaceholder('Email address').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  const loginResponse = page.waitForResponse((response) => response.url().includes('/auth/login'), { timeout: 15000 }).catch(() => null);
  await page.getByText('Sign in', { exact: true }).last().click();
  const authResponse = await loginResponse;
  if (authResponse) console.log(`Mobile login status: ${authResponse.status()}`);
  else console.log(`Mobile login did not reach auth API; page=${(await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400)}`);
  await page.getByText('Signed in as Parent').waitFor({ state: 'visible', timeout: 30000 });
  await page.getByText('Open My Assignments', { exact: true }).click();
  await page.getByText('My Assignments').first().waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1500);
  console.log(`Mobile assignment page: ${((await page.locator('body').innerText()).replace(/\s+/g, ' ')).slice(0, 700)}`);
  await page.screenshot({ path: path.join(output, 'mobile-parent-assignments.png'), fullPage: true });
  const smokeAssignment = page.getByText(/^Week 16 Playwright Smoke/).first();
  await smokeAssignment.waitFor({ state: 'visible', timeout: 30000 });
  for (const student of ['Alex Rivera', 'Elena Rodriguez', 'Marcus Chen', 'Priya Fernando', 'Dinuka Perera']) {
    if (!(await page.locator('body').innerText()).includes(student)) throw new Error(`Parent roster did not show ${student}.`);
  }
  await smokeAssignment.click();
  await page.getByText('Supporting materials', { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
  await page.getByText('_VidyaConnect_SRS.pdf', { exact: false }).waitFor({ state: 'visible', timeout: 30000 });
  await page.screenshot({ path: path.join(output, 'mobile-parent-assignment-detail.png'), fullPage: true });
  if (errors.length) throw new Error(`Mobile browser errors: ${errors.join(' | ')}`);
  console.log(JSON.stringify({ result: 'passed', page: `${baseUrl}/assignments`, screenshots: ['mobile-parent-assignments.png', 'mobile-parent-assignment-detail.png'] }, null, 2));
} finally {
  await browser.close();
}
