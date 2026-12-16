import { createRequire } from 'node:module';
import { access, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.dirname(fileURLToPath(import.meta.url));
const baseUrl = process.env.APP_URL || 'http://localhost:3000';
const email = process.env.TEACHER_EMAIL;
const password = process.env.TEACHER_PASSWORD;
if (!email || !password) throw new Error('Set TEACHER_EMAIL and TEACHER_PASSWORD before running this smoke test.');

await mkdir(root, { recursive: true });
async function capture(name) {
  // Full-page Chromium screenshots otherwise pin the sticky app bar over the
  // middle of the expanded page, obscuring form content in the evidence.
  await page.addStyleTag({ content: 'header.sticky{position:static!important;top:auto!important}' });
  await page.screenshot({ path: path.join(root, name), fullPage: true });
}
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const failures = [];
let uploadConfirmed = false;
page.on('pageerror', (error) => failures.push(error.message));
page.on('console', (message) => {
  // A browser injected caret style can trigger this known Next dev hydration
  // warning; it does not affect the rendered assignment flow.
  if (message.type() === 'error' && !message.text().includes('A tree hydrated but some attributes')) failures.push(`console: ${message.text()}`);
});
page.on('response', (response) => { if (response.url().includes('/api/auth/login')) console.log(`Login API status: ${response.status()}`); });
page.on('response', (response) => {
  const url = new URL(response.url());
  if (/\/assignments(?:\?|\/)/.test(url.pathname)) console.log(`Assignment API status: ${response.status()} ${url.pathname}`);
  if (/upload-url|\/confirm/.test(url.pathname)) {
    console.log(`File API status: ${response.status()} ${url.pathname}`);
    if (url.pathname.endsWith('/confirm') && response.ok()) uploadConfirmed = true;
  }
});
page.on('requestfailed', (request) => { if (request.url().includes('/api/auth/login')) console.log(`Login request failed: ${request.failure()?.errorText}`); });
page.on('request', (request) => { if (request.url().includes('/api/auth/login')) { const data = JSON.parse(request.postData() || '{}'); console.log(`Login request fields: email=${Boolean(data.email)}, password=${Boolean(data.password)}`); } });

try {
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.waitForFunction((expected) => document.querySelector('#email')?.value === expected, email);
  console.log(`Filled fields: email=${Boolean(await page.locator('#email').inputValue())}, password=${Boolean(await page.locator('#password').inputValue())}`);
  await page.getByRole('button', { name: 'Sign In to Portal' }).click();
  await page.waitForURL('**/dashboard/teacher', { timeout: 30000 });

  await page.goto(`${baseUrl}/assignments/teacher/create`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Your class').waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const select = document.querySelector('#assignment-class');
    return select instanceof HTMLSelectElement && select.options.length > 1;
  }, { timeout: 30000 });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const title = `Week 16 Playwright Smoke ${stamp}`;
  const now = new Date();
  now.setMinutes(now.getMinutes() - 1);
  const due = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const localInput = (date) => {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  };

  await page.getByLabel('Subject').selectOption({ label: 'Mathematics' });
  await page.getByLabel('Assignment Title').fill(title);
  await page.getByLabel('Description & Instructions').fill('Automated local smoke test; students hand in work physically in class.');
  await page.getByLabel('Publish date').fill(localInput(now));
  await page.getByLabel('Deadline').fill(localInput(due));
  const uploadPath = process.env.UPLOAD_FILE || path.resolve(root, '../../docs/requirements/_VidyaConnect_SRS.pdf');
  await access(uploadPath);
  await page.locator('input[type="file"]').first().setInputFiles(uploadPath);
  await page.getByRole('button', { name: 'Upload File' }).click();
  await page.getByRole('button', { name: 'Uploading...' }).waitFor({ state: 'hidden', timeout: 120000 });
  await page.getByText('Choose file to upload', { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
  const escapedFileName = path.basename(uploadPath).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await page.getByText(new RegExp(`📎\\s*${escapedFileName}`)).waitFor({ state: 'visible', timeout: 30000 });
  if (!uploadConfirmed) throw new Error('File service did not confirm the upload.');
  await capture('teacher-create.png');
  await page.getByRole('button', { name: 'Post Assignment' }).click();
  await page.waitForURL('**/calendar/teacher', { timeout: 30000 });
  // Assert a visible calendar event chip; assignment titles also appear in
  // hidden form options elsewhere in the page tree.
  await page.locator('button[title^="Week 16 Playwright Smoke"]').first().waitFor({ state: 'visible', timeout: 30000 });
  await capture('teacher-calendar.png');

  await page.goto(`${baseUrl}/assignments/teacher/tracking`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: /assignment/i }).first().waitFor({ state: 'visible', timeout: 30000 });
  await page.getByText(/^Loading assignments/).waitFor({ state: 'hidden', timeout: 30000 });
  const assignmentSelect = page.getByLabel('Select assignment');
  await assignmentSelect.waitFor({ state: 'visible', timeout: 30000 });
  const assignmentId = await assignmentSelect.locator('option').evaluateAll((options, wantedTitle) => options.find((option) => option.textContent?.includes(wantedTitle))?.value, title);
  if (!assignmentId) throw new Error('Published test assignment was not in the tracking selector.');
  await assignmentSelect.selectOption(assignmentId);
  await page.locator('table tbody tr').first().waitFor({ state: 'visible', timeout: 30000 });
  await capture('teacher-tracking.png');

  if (failures.length) throw new Error(`Browser runtime errors: ${failures.join(' | ')}`);
  console.log(JSON.stringify({ result: 'passed', assignmentTitle: title, screenshots: ['teacher-create.png', 'teacher-calendar.png', 'teacher-tracking.png'] }, null, 2));
} finally {
  await browser.close();
}
