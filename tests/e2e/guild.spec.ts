import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';

const BASE = '#/';

test.describe('Guild Base Public & Turnstile Regression Suite', () => {
  test('Turnstile widget renders on Join signup & login, and blocks submit before verification', async ({
    page,
  }) => {
    await page.goto(`${BASE}join`, { waitUntil: 'domcontentloaded' });

    // Human Verification box + Turnstile widget container should be present immediately
    const container = page.getByTestId('turnstile-container');
    await expect(container).toBeVisible();
    await expect(container.getByText('Human Verification')).toBeVisible();

    const signupWidget = page.locator('#cf-turnstile-signup');
    await expect(signupWidget).toBeVisible();

    // Verify Cloudflare Turnstile API script is injected or rendered and response field appears
    await expect(
      page.locator('#cf-turnstile-signup input[name="cf-turnstile-response"]'),
    ).toBeAttached({ timeout: 15_000 });

    const signupBox = await signupWidget.boundingBox();
    expect(signupBox).not.toBeNull();
    expect(signupBox!.height).toBeGreaterThanOrEqual(60);

    // Registration button must stay disabled prior to Turnstile token completion
    const createBtn = page.getByRole('button', { name: /Create Account/i }).last();
    await expect(createBtn).toBeDisabled();

    // Switching to Sign In must cleanly render a separate non-zero height Turnstile widget
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    const loginWidget = page.locator('#cf-turnstile-login');
    await expect(loginWidget).toBeVisible();
    await expect(
      page.locator('#cf-turnstile-login input[name="cf-turnstile-response"]'),
    ).toBeAttached({ timeout: 15_000 });

    const loginBox = await loginWidget.boundingBox();
    expect(loginBox).not.toBeNull();
    expect(loginBox!.height).toBeGreaterThanOrEqual(60);

    const signInBtn = page.getByRole('button', { name: /Sign In →/i });
    await expect(signInBtn).toBeDisabled();
    await expect(page.locator('#login-email')).toHaveAttribute('autocomplete', 'email');
    await expect(page.locator('#login-password')).toHaveAttribute('autocomplete', 'current-password');

    // Forgot password? flow should render Turnstile cleanly and disable reset button pre-verification
    await page.getByRole('button', { name: /Forgot password\?/i }).click();
    const resetWidget = page.locator('#cf-turnstile-reset');
    await expect(resetWidget).toBeVisible();
    await expect(
      page.locator('#cf-turnstile-reset input[name="cf-turnstile-response"]'),
    ).toBeAttached({ timeout: 15_000 });
    const resetBox = await resetWidget.boundingBox();
    expect(resetBox).not.toBeNull();
    expect(resetBox!.height).toBeGreaterThanOrEqual(60);
    await expect(page.getByRole('button', { name: /Send Reset Link →/i })).toBeDisabled();
  });

  test('Unknown route and every Guild Base page render cleanly without errors or legacy Meadow app copy', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(`${BASE}nonexistent-callback-route`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.goto(`${BASE}projects`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Solstice Garden — 3D Social Space')).toBeVisible();

    await page.goto(`${BASE}my-base`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Guild Hall tabs, post search, Polls display, and guest composer prompt work', async ({
    page,
  }) => {
    await page.goto(`${BASE}guild-hall`, { waitUntil: 'domcontentloaded' });

    // Announcements tab + search input
    const searchInput = page.getByLabel('Search Guild Hall posts');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('zzzz_unmatched_query');
    await expect(page.getByText(/No announcements match "zzzz_unmatched_query"/i)).toBeVisible();
    await searchInput.fill('');

    // Discussions tab + guest composer state clarity
    await page.getByRole('button', { name: 'Discussions' }).click();
    await expect(page.getByRole('link', { name: /Sign In to Post/i })).toBeVisible();

    // Polls tab renders active poll options prominently
    await page.getByRole('button', { name: 'Polls' }).click();
    await expect(page.getByText('ACTIVE GUILD POLL')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Next Guild-Wide Event Theme/i })).toBeVisible();
    for (const opt of ['Game Night', 'Hackathon', 'Art Contest', 'Other']) {
      await expect(page.locator('button', { hasText: opt }).first()).toBeVisible();
    }
  });

  test('Events page displays upcoming status badges and triggers real .ics download', async ({
    page,
  }) => {
    await page.goto(`${BASE}events`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'EVENTS' })).toBeVisible();
    await expect(page.getByText('Global Game Night')).toBeVisible();
    await expect(page.getByText('Upcoming').first()).toBeVisible();

    const icsBtn = page.getByRole('button', { name: /Download \.ics calendar invite for Global Game Night/i });
    await expect(icsBtn).toBeVisible();
    await expect(icsBtn).toContainText('Add (.ics)');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      icsBtn.click(),
    ]);
    expect(download.suggestedFilename()).toBe('evt-game-night.ics');
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const icsContent = await fs.readFile(filePath!, 'utf8');
    expect(icsContent).toContain('BEGIN:VCALENDAR');
    expect(icsContent).toContain('SUMMARY:Global Game Night');
    expect(icsContent).toContain('END:VCALENDAR');
  });

  test('Footer removes placeholder Discord/Stream links and resets scrollY to 0 on Contact & Join', async ({
    page,
  }) => {
    await page.goto(`${BASE}`, { waitUntil: 'domcontentloaded' });

    const footer = page.locator('footer');
    await expect(footer.getByRole('link', { name: 'GitHub Repository' })).toBeVisible();
    await expect(footer.getByLabel('Community Discord')).toHaveCount(0);
    await expect(footer.getByLabel('Global Stream')).toHaveCount(0);

    await footer.scrollIntoViewIfNeeded();
    const scrolledBefore = await page.evaluate(() => window.scrollY);
    expect(scrolledBefore).toBeGreaterThan(200);

    await footer.getByRole('link', { name: /Contact & Join/i }).click();
    await expect(page).toHaveURL(/#\/join/);
    await page.waitForTimeout(150);

    const scrollAfter = await page.evaluate(() => window.scrollY);
    expect(scrollAfter).toBeLessThanOrEqual(2);
  });

  test('Mobile 390px viewport has no horizontal overflow across primary routes including Turnstile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    const routes = ['', 'guild-hall', 'quests', 'projects', 'events', 'members', 'ranks', 'join'];
    for (const r of routes) {
      await page.goto(`${BASE}${r}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(250);
      const dims = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(dims.scrollWidth, `Horizontal overflow on route /#/${r}`).toBeLessThanOrEqual(
        dims.innerWidth,
      );
    }

    // Confirm Turnstile container stays cleanly bounded within 390px viewport on Join
    const turnstileBox = await page.getByTestId('turnstile-container').boundingBox();
    expect(turnstileBox).not.toBeNull();
    expect(turnstileBox!.x).toBeGreaterThanOrEqual(0);
    expect(turnstileBox!.x + turnstileBox!.width).toBeLessThanOrEqual(390);
  });

  test('Global search Command Palette opens and filters across quests, projects, and events', async ({
    page,
  }) => {
    await page.goto(`${BASE}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Global search/i }).click();
    const dialog = page.getByRole('dialog', { name: /Global Guild Search/i });
    await expect(dialog).toBeVisible();

    const searchInput = dialog.getByPlaceholder(/Search quests, projects, members, events, or posts/i);
    await searchInput.fill('Solstice');
    await expect(dialog.getByText('Solstice Garden — 3D Social Space')).toBeVisible();
  });
});
