import { test } from '@playwright/test';

test('TC-P04: Inspect Parent Login page DOM structure', async ({ page }) => {
  await page.goto('/login');

  await page.waitForTimeout(1500);

  const domElements = await page.locator('body *').evaluateAll(nodes =>
    nodes.slice(0, 150).map(element => ({
      tag: element.tagName,
      text: (element.textContent || '').trim().slice(0, 100),
      role: element.getAttribute('role'),
      type: element.getAttribute('type'),
      placeholder: element.getAttribute('placeholder'),
      accessibilityLabel: element.getAttribute('aria-label'),
      testID: element.getAttribute('data-testid'),
      className: typeof element.className === 'string'
        ? element.className
        : ''
    }))
  );

  console.log(
    'LOGIN PAGE DOM ELEMENTS:',
    JSON.stringify(domElements, null, 2)
  );

  await page.screenshot({
    path: 'test-results/TC-P04-login-dom-inspection.png',
    fullPage: true
  });
});
