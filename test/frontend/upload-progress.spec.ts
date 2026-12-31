import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('upload finalization, cancellation, failure and retry', async ({ page }) => {
  await page.addInitScript(() => {
    const send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      (window as unknown as { testUpload: XMLHttpRequest }).testUpload = this;
      return send.call(this, body);
    };
  });
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Upload User');
  await page.getByLabel('Email').fill(`upload-${randomUUID()}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('test-password-123');
  await page.getByLabel('Organization name').fill('Upload Organization');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto('/documents');
  await page.getByRole('button', { name: 'Upload Document' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Document title').fill('Upload test');
  await dialog.getByLabel('Category').selectOption('DEVELOPMENT');
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'test.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('test upload'),
  });

  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let attempts = 0;
  await page.route('**/api/documents', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }
    attempts++;
    if (attempts === 1) {
      await gate;
      await route.abort().catch(() => {});
    } else if (attempts === 2) {
      await route.fulfill({ status: 400, json: { message: 'Upload rejected' } });
    } else if (attempts === 3) {
      await route.fulfill({
        status: 502,
        json: { code: 'BACKEND_UNAVAILABLE', message: 'Unavailable' },
      });
    } else {
      await route.continue();
    }
  });
  await dialog.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(dialog.getByLabel('Upload progress')).toBeVisible();
  await page.evaluate(() => {
    const upload = (window as unknown as { testUpload: XMLHttpRequest }).testUpload.upload;
    upload.dispatchEvent(
      new ProgressEvent('progress', { lengthComputable: true, loaded: 999, total: 1000 }),
    );
  });
  await expect(dialog.getByLabel('Upload progress')).toHaveAttribute('value', '99');
  await page.evaluate(() => {
    (window as unknown as { testUpload: XMLHttpRequest }).testUpload.upload.dispatchEvent(
      new ProgressEvent('load'),
    );
  });
  await expect(dialog.getByText('Transfer complete. Finalizing document…')).toBeVisible();
  await expect(dialog.getByLabel('Document title')).toBeDisabled();
  await dialog.locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect(dialog.getByLabel('Document title')).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel upload' }).click();
  await expect(dialog.getByText(/document may still have been created/)).toBeVisible();
  release?.();
  await dialog.getByRole('button', { name: 'Retry upload' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Upload rejected');
  await expect(dialog.getByText(/response was lost/)).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Retry upload' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Unavailable');
  await expect(dialog.getByText(/response was lost/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Retry upload' }).click();
  await expect(dialog.getByText('Document uploaded successfully.')).toBeVisible();
  expect(attempts).toBe(4);
});

test('cancelling a real in-progress upload removes the staged file', async ({ page, context }) => {
  test.setTimeout(90_000);
  const { readdir } = await import('node:fs/promises');
  const uploads = process.env.UPLOADS_DIR;
  if (!uploads) {
    throw new Error('Missing isolated upload directory');
  }
  const files = async () =>
    (await readdir(uploads, { recursive: true, withFileTypes: true })).filter((entry) =>
      entry.isFile(),
    ).length;
  const before = await files();
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Cancel User');
  await page.getByLabel('Email').fill(`cancel-${randomUUID()}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('test-password-123');
  await page.getByLabel('Organization name').fill('Cancel Organization');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goto('/documents');
  await page.getByRole('button', { name: 'Upload Document' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Document title').fill('Interrupted upload');
  await dialog.getByLabel('Category').selectOption('DEVELOPMENT');
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'large.txt',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(8 * 1024 * 1024, 'a'),
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: 128 * 1024,
  });
  await dialog.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect.poll(files, { timeout: 30_000 }).toBeGreaterThan(before);
  await expect(dialog.getByLabel('Upload progress')).toBeVisible();
  await expect
    .poll(async () => Number(await dialog.getByLabel('Upload progress').getAttribute('value')))
    .toBeGreaterThan(0);
  await dialog.getByRole('button', { name: 'Cancel upload' }).click();
  await expect(dialog.getByText(/document may still have been created/)).toBeVisible();
  await expect.poll(files, { timeout: 30_000 }).toBe(before);
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await page.reload();
  await expect(page.getByText('Interrupted upload')).toHaveCount(0);
});
