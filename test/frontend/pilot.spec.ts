import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('pilot shell, appearance and responsive dashboard', async ({ page }) => {
  test.setTimeout(90000);

  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      const surface = document.querySelector('main')?.parentElement?.parentElement ?? document.body;

      (window as unknown as { firstThemeFrame: unknown }).firstThemeFrame = {
        theme: document.documentElement.getAttribute('data-theme'),
        background: getComputedStyle(surface).backgroundColor,
      };
    });
  });

  await page.goto('/register');
  await page.getByLabel('Full name').fill('Pilot User');
  await page.getByLabel('Email').fill(`pilot-${randomUUID()}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('test-password-123');
  await page.getByLabel('Organization name').fill('Pilot Organization');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await page.screenshot({ path: `/tmp/akh-pilot-after-${width}.png`, fullPage: true });
  }
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => {
      const sizes = Array.from(document.querySelectorAll<HTMLElement>('body *')).map(
        (element) => [element, parseFloat(getComputedStyle(element).fontSize)] as const,
      );

      for (const [element, size] of sizes) element.style.fontSize = `${size * 2}px`;
    });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  }
  await page.setViewportSize({ width: 375, height: 900 });
  const navigation = page.getByRole('button', { name: 'Open navigation' });
  await navigation.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Navigation' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    await expect
      .poll(() => dialog.evaluate((node) => node.contains(document.activeElement)))
      .toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(navigation).toBeFocused();
  await navigation.click();
  await dialog.getByRole('link', { name: 'Documents' }).click();
  await expect(page).toHaveURL(/\/documents/);
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'A Alex' }).click();
  await page.getByLabel('Appearance').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { firstThemeFrame: unknown }).firstThemeFrame),
    )
    .toEqual({ theme: 'dark', background: 'rgb(25, 29, 37)' });
  await page.getByRole('button', { name: 'Upload Document' }).click();
  const upload = page.getByRole('dialog');
  await expect(upload).toBeVisible();
  await expect(upload.getByLabel('Document title')).toBeVisible();
  await upload.getByLabel('Document title').fill('Pilot mobile document');
  await upload.getByLabel('Category').selectOption('DEVELOPMENT');
  await upload.locator('input[type=file]').setInputFiles({
    name: 'pilot.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Pilot upload'),
  });
  await upload.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(upload).toBeHidden();
  await page.getByRole('link', { name: 'Pilot mobile document' }).click();
  await expect(page.getByRole('heading', { name: 'Pilot mobile document' })).toBeVisible();
  await page.getByRole('button', { name: 'A Alex' }).click();
  await page.getByLabel('Appearance').selectOption('system');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
