import { test } from '@playwright/test';

test('TC-P03: Inspect interactive elements on parent login page', async ({ page }) => {
  await page.goto('/login');

  const elements = await page.locator(
    'button, a, input, [role], [tabindex], [onclick]'
  ).evaluateAll(nodes =>
    nodes.map(element => ({
      tag: element.tagName,
      text: element.innerText,
      type: element.getAttribute('type'),
      role: element.getAttribute('role'),
      placeholder: element.getAttribute('placeholder'),
      ariaLabel: element.getAttribute('aria-label'),
      className: element.className,
      tabIndex: element.getAttribute('tabindex')
    }))
  );

  console.log('INTERACTIVE ELEMENTS:', JSON.stringify(elements, null, 2));

  await page.screenshot({
    path: 'test-results/TC-P03-login-controls.png',
    fullPage: true
  });
});
