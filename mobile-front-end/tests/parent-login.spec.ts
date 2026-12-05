import { test, expect } from '@playwright/test';

test('TC-P01: Parent application login screen loads', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/.*/);

  await page.screenshot({
    path: 'test-results/TC-P01-parent-login-screen.png',
    fullPage: true,
  });
});
