import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('authentication, session persistence and documents', async ({ page }) => {
  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'test-password-123';
  await page.goto('/documents');
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Test User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Organization name').fill('Test Organization');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.goto('/documents');
  await page.getByRole('button', { name: 'Upload Document' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Document title').fill('Playwright document');
  await dialog.getByLabel('Category').selectOption('DEVELOPMENT');
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'example.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Isolated test document'),
  });
  await dialog.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(dialog.getByText('Document uploaded successfully.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('link', { name: 'Playwright document' }).click();
  await expect(page.getByRole('heading', { name: 'Playwright document' })).toBeVisible();
  await expect(page.getByText('example.txt')).toBeVisible();
  await page.getByRole('button', { name: 'Test User' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/documents');
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});
