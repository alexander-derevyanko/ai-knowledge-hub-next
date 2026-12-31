import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('authentication feedback and recovery', async ({ page }) => {
  // The full real-service flow includes cold route compilation in CI.
  test.setTimeout(60000);
  const email = `feedback-${randomUUID()}@example.com`;
  const password = 'test-password-123';
  await page.goto('/register');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Full name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Name is required', { exact: true })).toBeVisible();
  await page.getByLabel('Full name').fill('Test User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Organization name').fill('Test Organization');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Test User' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toBeVisible();
  await page.route('**/api/auth/login', (route) => route.abort());
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText(
    'Unable to connect to the authentication server',
  );
  await page.unroute('**/api/auth/login');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Test User' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Test User');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Organization name').fill('Test Organization');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.locator('form').getByRole('alert')).toBeVisible();
});

for (const [theme, scheme] of [
  ['light', 'light'],
  ['dark', 'dark'],
  ['system', 'light'],
  ['system', 'dark'],
] as const) {
  for (const route of ['/login', '/register'] as const) {
    test(`${route} fits each viewport with ${theme} / ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/login');
      await page.evaluate((value) => localStorage.setItem('theme', value), theme);
      for (const width of [320, 375, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
        for (const textSize of ['100%', '200%']) {
          await page.locator('html').evaluate((element, size) => {
            element.style.fontSize = size;
          }, textSize);
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          ).toBe(true);
          const controls = await page
            .locator('main input, main button, main a')
            .evaluateAll((elements) =>
              elements.map((element) => {
                const rect = element.getBoundingClientRect();
                const style = getComputedStyle(element);
                return {
                  left: rect.left,
                  right: rect.right,
                  width: rect.width,
                  height: rect.height,
                  visibility: style.visibility,
                  display: style.display,
                };
              }),
            );
          expect(controls).toHaveLength(route === '/login' ? 5 : 7);
          for (const control of controls) {
            expect(control.display).not.toBe('none');
            expect(control.visibility).toBe('visible');
            expect(control.width).toBeGreaterThan(0);
            expect(control.height).toBeGreaterThan(0);
            expect(control.left).toBeGreaterThanOrEqual(0);
            expect(control.right).toBeLessThanOrEqual(width + 0.5);
          }
        }
      }
    });
  }
}

for (const kind of ['login', 'register'] as const) {
  test(`${kind} shows pending feedback until the request finishes`, async ({ page }) => {
    await page.goto(`/${kind}`);
    if (kind === 'register') {
      await page.getByLabel('Full name').fill('Test User');
      await page.getByLabel('Organization name').fill('Test Organization');
    }
    await page.getByLabel('Email').fill('pending@example.com');
    await page.getByLabel('Password', { exact: true }).fill('test-password-123');
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let received!: () => void;
    const requestReceived = new Promise<void>((resolve) => {
      received = resolve;
    });
    await page.route(`**/api/auth/${kind}`, async (route) => {
      received();
      await gate;
      await route.abort();
    });
    try {
      await page
        .getByRole('button', { name: kind === 'login' ? 'Sign in' : 'Create account', exact: true })
        .click();
      await requestReceived;
      await expect(
        page.getByRole('button', {
          name: kind === 'login' ? 'Signing in...' : 'Creating account...',
        }),
      ).toBeDisabled();
      await expect(page.getByLabel('Email')).toBeDisabled();
      await expect(page.getByLabel('Password', { exact: true })).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Show password' })).toBeDisabled();
      if (kind === 'register') {
        await expect(page.getByLabel('Full name')).toBeDisabled();
        await expect(page.getByLabel('Organization name')).toBeDisabled();
      }
    } finally {
      release();
    }
    await expect(page.locator('form').getByRole('alert')).toHaveText(
      'Unable to connect to the authentication server',
    );
    await expect(page.getByLabel('Email')).toBeEnabled();
    await expect(
      page.getByRole('button', {
        name: kind === 'login' ? 'Sign in' : 'Create account',
        exact: true,
      }),
    ).toBeEnabled();
  });
}
