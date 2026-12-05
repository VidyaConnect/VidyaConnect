import { test, expect } from '@playwright/test';

test('TC-P05: Parent login validation with empty fields', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByPlaceholder('Enter your registered email')).toBeVisible();
  await expect(page.getByPlaceholder('Enter your password')).toBeVisible();

  await page.getByText('Login to Account', { exact: true }).click();

  await expect(page.getByText('Email and password are required')).toBeVisible();

  await page.screenshot({
    path: 'test-results/TC-P05-empty-login-validation.png',
    fullPage: true,
  });
});
