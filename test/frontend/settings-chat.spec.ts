import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

test('settings identity and theme, and demo chat retry', async ({ page }, testInfo) => {
  test.setTimeout(90000);

  let instrumented = 0;
  await page.route('**/_next/static/chunks/**/*.js*', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    const marker = 'Math.random() < 0.5';

    if (!body.includes('Mock API error: Something went wrong')) {
      await route.fulfill({ response });

      return;
    }

    const occurrences = body.split(marker).length - 1;

    instrumented += occurrences;
    const patched = body.replace(
      marker,
      '((globalThis.__chatTestAttempts = (globalThis.__chatTestAttempts || 0) + 1) === 1)',
    );

    await route.fulfill({ response, body: patched });
  });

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

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/chat');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(instrumented).toBe(1);
  await expect(page.getByText('Demo only. Responses and sources are simulated.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start a conversation' })).toBeVisible();

  const input = page.getByLabel('Ask a question');
  await input.fill('What is this?');
  await input.evaluate((element) => {
    const form = element.closest('form');
    form?.requestSubmit();
    form?.requestSubmit();
  });
  await expect(
    page.getByRole('status').filter({ hasText: 'Preparing a demo response' }),
  ).toBeVisible();
  await input.fill('Second question');
  await expect(page.getByRole('button', { name: 'Send message' })).toBeDisabled();
  await input.press('Enter');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByText('Second question', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Try again' }).focus();
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(page.getByText('Assistant · Demo')).toBeVisible();
  await expect(page.getByText('Demo sources')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Conversation' }).getByRole('alert')).toHaveCount(
    0,
  );
  await expect(page.getByText('What is this?', { exact: true })).toHaveCount(1);
  await expect(page.getByText('Assistant · Demo')).toHaveCount(1);

  const timestampContrast = await page
    .locator('time')
    .first()
    .evaluate((element) => {
      const luminance = (color: string) => {
        const channels = color
          .match(/[\d.]+/g)
          ?.slice(0, 3)
          .map(Number);
        if (!channels || channels.length !== 3) {
          throw new Error(`Unexpected color: ${color}`);
        }
        const linear = channels.map((value) => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
      };
      const text = luminance(getComputedStyle(element).color);
      const parent = element.parentElement;
      if (!parent) {
        throw new Error('Timestamp has no message bubble');
      }
      const background = luminance(getComputedStyle(parent).backgroundColor);
      return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
    });
  expect(timestampContrast).toBeGreaterThanOrEqual(4.5);

  const longQuestion = 'long-content-'.repeat(100);
  await input.fill(longQuestion);
  await input.press('Enter');
  await expect(page.getByText(longQuestion, { exact: true })).toBeVisible();
  await expect(page.getByText('Assistant · Demo')).toHaveCount(2);
  const conversation = page.getByRole('region', { name: 'Conversation' });
  await expect
    .poll(() => conversation.evaluate((element) => element.scrollHeight > element.clientHeight))
    .toBe(true);
  await conversation.evaluate((element) => {
    element.scrollTop = 0;
  });
  await conversation.focus();
  await page.keyboard.press('PageDown');
  await expect(conversation).toBeFocused();
  await expect.poll(() => conversation.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

  await conversation.evaluate((element) => {
    element.scrollTop = 0;
  });
  await input.fill('New question from the top');
  await input.press('Enter');
  await expect(page.getByText('New question from the top', { exact: true })).toBeVisible();
  await expect
    .poll(() =>
      conversation.evaluate(
        (element) => element.scrollHeight - element.scrollTop - element.clientHeight,
      ),
    )
    .toBeLessThan(40);
  await expect(page.getByText('Assistant · Demo')).toHaveCount(3);

  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 480 : 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath(`chat-${width}.png`) });
    await page.evaluate(() => {
      const elements = Array.from(document.querySelectorAll<HTMLElement>('body *'));
      const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
      elements.forEach((element, index) => {
        element.dataset.previousFontSize = element.style.fontSize;
        element.style.fontSize = `${sizes[index] * 2}px`;
      });
    });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await page.evaluate(() => {
      for (const element of document.querySelectorAll<HTMLElement>('[data-previous-font-size]')) {
        element.style.fontSize = element.dataset.previousFontSize ?? '';
        delete element.dataset.previousFontSize;
      }
    });
  }
});

test('settings redirects when the session is missing or expired', async ({ page, context }) => {
  await page.goto('/settings');
  await expect(page).toHaveURL(/\/login/);

  await context.addCookies([
    { name: 'session_id', value: 'expired-test-session', url: new URL(page.url()).origin },
  ]);
  await page.goto('/settings');
  await expect(page).toHaveURL(/\/login/);
});
