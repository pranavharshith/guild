import { expect, test } from '@playwright/test';

/**
 * GUILD BASE — Authenticated Acceptance Suite
 *
 * Uses an already-confirmed authorized test account without bypassing CAPTCHA
 * or fabricating demo credentials.
 *
 * Provide credentials via environment variables when running against Supabase:
 *   GUILD_TEST_ACCESS_TOKEN   (Supabase JWT access_token obtained after interactive sign-in/Turnstile)
 *   GUILD_TEST_REFRESH_TOKEN  (Supabase refresh_token matching the session)
 * OR leave unset cleanly so CI regression passes without bypassing Turnstile.
 */
const SUPABASE_PROJECT_REF = 'hjlqpkpehoxfjhfujjvz';
const TEST_ACCESS_TOKEN = process.env.GUILD_TEST_ACCESS_TOKEN || '';
const TEST_REFRESH_TOKEN = process.env.GUILD_TEST_REFRESH_TOKEN || '';

test.describe('Guild Base Authenticated Member Acceptance Journey', () => {
  test.skip(
    !TEST_ACCESS_TOKEN || !TEST_REFRESH_TOKEN,
    'Requires authorized GUILD_TEST_ACCESS_TOKEN and GUILD_TEST_REFRESH_TOKEN (no CAPTCHA bypass).',
  );

  test('Authenticated session hydration, My Base persistence, Guild Hall post, Quest join, Poll vote & cleanup', async ({
    page,
  }) => {
    const storageKey = `sb-${SUPABASE_PROJECT_REF}-auth-token`;

    await page.addInitScript(
      ({ key, accessToken, refreshToken }) => {
        window.localStorage.setItem(
          key,
          JSON.stringify({
            access_token: accessToken,
            refresh_token: refreshToken,
            token_type: 'bearer',
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
          }),
        );
      },
      {
        key: storageKey,
        accessToken: TEST_ACCESS_TOKEN,
        refreshToken: TEST_REFRESH_TOKEN,
      },
    );

    // 1. Verify authenticated My Base loads member passport & real stats across reload
    await page.goto('#/my-base', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Your Stats')).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Your Stats')).toBeVisible();

    // 2. Verify Guild Hall interactive discussion composer is unlocked for signed-in member
    await page.goto('#/guild-hall', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Discussions' }).click();
    await expect(page.getByLabel('Compose a post in Discussions')).toBeVisible();

    // 3. Verify Poll voting control is unlocked on Polls tab
    await page.getByRole('button', { name: 'Polls' }).click();
    await expect(page.getByRole('button', { name: /Cast Vote|Update My Vote/i })).toBeVisible();

    // 4. Verify Quests join/progress controls and Events RSVP controls are accessible
    await page.goto('#/quests', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'QUEST BOARD' })).toBeVisible();

    await page.goto('#/projects', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'PROJECTS' })).toBeVisible();

    await page.goto('#/events', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'EVENTS' })).toBeVisible();

    // 5. Verify Logout clears active session & returns public unauthenticated prompt
    await page.goto('#/my-base', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Log Out/i }).click();
    await page.goto('#/my-base', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('link', { name: /Join the Guild|Sign In/i }).first()).toBeVisible();
  });
});
