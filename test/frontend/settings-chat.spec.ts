import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('settings identity and theme, and demo chat retry', async ({ page }, testInfo) => {
  test.setTimeout(90000);
  const email = `settings-${randomUUID()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Settings User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('test-password-123');
  await page.getByLabel('Organization name').fill('Settings Organization');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.getByRole('button', { name: 'Settings User' }).click();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Settings User' }).click();
  await expect(page.getByRole('button', { name: 'Dark appearance' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page
    .getByRole('group', { name: 'Appearance' })
    .last()
    .getByRole('button', { name: 'System', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'System', exact: true }).first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.goto('/chat');
  await page.evaluate(() => {
    let attempts = 0;
    Math.random = () => (attempts++ === 0 ? 0 : 1);
  });
  await expect(page.getByText('Demo only. Responses and sources are simulated.')).toBeVisible();
  const input = page.getByLabel('Ask a question');
  await input.fill('What is this?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(input).toBeFocused();
  await expect(page.getByText('Assistant · Demo')).toBeVisible();
  await expect(page.getByText('Demo sources')).toBeVisible();
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath(`chat-${width}.png`) });
  }
});
