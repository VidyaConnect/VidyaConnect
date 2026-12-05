import { test, expect } from '@playwright/test';

test('TC-P02: Parent login page loads and displays its interface', async ({ page }) => {
  await page.goto('/login');

  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator('body')).toBeVisible();

  console.log('PAGE TITLE:', await page.title());
  console.log('PAGE TEXT:', await page.locator('body').innerText());

  const inputs = await page.locator('input').evaluateAll(elements =>
    elements.map(element => ({
      type: element.getAttribute('type'),
      placeholder: element.getAttribute('placeholder'),
      name: element.getAttribute('name'),
      id: element.getAttribute('id'),
      ariaLabel: element.getAttribute('aria-label')
    }))
  );

  console.log('LOGIN INPUT FIELDS:', JSON.stringify(inputs, null, 2));

  const buttons = await page.getByRole('button').allTextContents();
  console.log('LOGIN BUTTONS:', JSON.stringify(buttons));

  await page.screenshot({
    path: 'test-results/TC-P02-parent-login-interface.png',
    fullPage: true
  });
});
