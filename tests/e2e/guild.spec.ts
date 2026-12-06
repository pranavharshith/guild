import { expect, test } from '@playwright/test';

const BASE = '#/';

test.describe('Guild Base Public & Turnstile Regression Suite', () => {
  test('Turnstile widget renders on Join signup & login, and blocks submit before verification', async ({
    page,
  }) => {
    await page.goto(`${BASE}join`, { waitUntil: 'domcontentloaded' });

    const container = page.getByTestId('turnstile-container');
    await expect(container).toBeVisible();
    await expect(container.getByText('Human Verification')).toBeVisible();

    const signupWidget = page.locator('#cf-turnstile-signup');
    await expect(signupWidget).toBeVisible();

    await expect(
      page.locator('#cf-turnstile-signup input[name="cf-turnstile-response"]'),
    ).toBeAttached({ timeout: 15_000 });

    const signupBox = await signupWidget.boundingBox();
    expect(signupBox).not.toBeNull();
    expect(signupBox!.width).toBeGreaterThanOrEqual(250);
    expect(signupBox!.height).toBeGreaterThanOrEqual(60);

    // Live Cloudflare challenge iframe must be attached and loaded (inside closed shadow root via frames())
    await expect
      .poll(() => page.frames().some((f) => f.url().includes('challenges.cloudflare.com')), {
        timeout: 15_000,
      })
      .toBe(true);

    // Confirm secret key is never exposed in page markup
    const htmlContent = await page.content();
    expect(htmlContent).not.toMatch(/TURNSTILE_SECRET|service_role/i);

    const createBtn = page.getByRole('button', { name: /Create Account/i }).last();
    await expect(createBtn).toBeDisabled();

    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    const loginWidget = page.locator('#cf-turnstile-login');
    await expect(loginWidget).toBeVisible();
    await expect(
      page.locator('#cf-turnstile-login input[name="cf-turnstile-response"]'),
    ).toBeAttached({ timeout: 15_000 });

    const loginBox = await loginWidget.boundingBox();
    expect(loginBox).not.toBeNull();
    expect(loginBox!.width).toBeGreaterThanOrEqual(250);
    expect(loginBox!.height).toBeGreaterThanOrEqual(60);

    const signInBtn = page.getByRole('button', { name: /Sign In →/i });
    await expect(signInBtn).toBeDisabled();
    await expect(page.locator('#login-email')).toHaveAttribute('autocomplete', 'email');
    await expect(page.locator('#login-password')).toHaveAttribute('autocomplete', 'current-password');

    await page.getByRole('button', { name: /Forgot password\?/i }).click();
    const resetWidget = page.locator('#cf-turnstile-reset');
    await expect(resetWidget).toBeVisible();
    await expect(
      page.locator('#cf-turnstile-reset input[name="cf-turnstile-response"]'),
    ).toBeAttached({ timeout: 15_000 });
    const resetBox = await resetWidget.boundingBox();
    expect(resetBox).not.toBeNull();
    expect(resetBox!.width).toBeGreaterThanOrEqual(250);
    expect(resetBox!.height).toBeGreaterThanOrEqual(60);
    await expect(page.getByRole('button', { name: /Send Reset Link →/i })).toBeDisabled();
  });

  test('Clean fresh Guild Base pages render without errors or unrelated app references', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(`${BASE}nonexistent-callback-route`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.goto(`${BASE}projects`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'PROJECTS', exact: true })).toBeVisible();
    const projectsBody = await page.locator('main').innerText();
    expect(projectsBody.toLowerCase()).not.toContain('meadow');
    expect(projectsBody.toLowerCase()).not.toContain('solstice');
    expect(projectsBody.toLowerCase()).not.toContain('optix');
    expect(projectsBody.toLowerCase()).not.toContain('creature fusion');

    await page.goto(`${BASE}quests`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'QUEST BOARD', exact: true })).toBeVisible();

    await page.goto(`${BASE}events`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'EVENTS', exact: true })).toBeVisible();

    await page.goto(`${BASE}my-base`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Guild Hall tabs, post search, Polls clean state, and guest composer prompt work', async ({
    page,
  }) => {
    await page.goto(`${BASE}guild-hall`, { waitUntil: 'domcontentloaded' });

    const searchInput = page.getByLabel('Search Guild Hall posts');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('zzzz_unmatched_query');
    await expect(page.getByText(/No announcements match "zzzz_unmatched_query"/i)).toBeVisible();
    await searchInput.fill('');

    // Announcements displays officer-only broadcast notice
    await expect(
      page.getByText(/Official Announcements are restricted to/i),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Discussions' }).first().click();
    await expect(page.getByRole('link', { name: /Sign In to Post/i })).toBeVisible();

    await page.getByRole('button', { name: 'Introductions' }).first().click();
    await expect(page.getByRole('link', { name: /Sign In to Post/i })).toBeVisible();

    await page.getByRole('button', { name: 'Polls' }).first().click();
    await expect(page.getByText('ACTIVE GUILD POLL')).toBeVisible();
  });

  test('Home renders vector World Map with region zoom controls and Ranks shows Governance Permissions Matrix', async ({
    page,
  }) => {
    await page.goto(`${BASE}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('img', { name: /Global Guild Base membership map/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Americas' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Europe & Africa' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Asia-Pacific' })).toBeVisible();

    await page.goto(`${BASE}ranks`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/GUILD ROLES & GOVERNANCE PERMISSIONS/i)).toBeVisible();
    await expect(page.getByText('Guildmaster').first()).toBeVisible();
    await expect(page.getByText('Submaster').first()).toBeVisible();
  });

  test('Header navigation links never wrap or squeeze across 1024px, 1280px, and 390px viewports', async ({
    page,
  }) => {
    for (const width of [1024, 1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${BASE}`, { waitUntil: 'domcontentloaded' });
      const issues = await page.evaluate((vw) => {
        const header = document.querySelector('header');
        if (!header) return ['Missing header'];
        const bad: string[] = [];
        if (header.scrollWidth > vw) {
          bad.push(`Header scrollWidth ${header.scrollWidth} > ${vw}`);
        }
        header.querySelectorAll('a, button').forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          if (rect.height > 54) {
            bad.push(`Wrapped header item "${el.textContent?.trim()}" height=${rect.height}`);
          }
          if (rect.right > vw + 1) {
            bad.push(`Clipped header item "${el.textContent?.trim()}" right=${rect.right}`);
          }
        });
        return bad;
      }, width);
      expect(issues, `Header layout issues at width ${width}px`).toEqual([]);
    }

    // Desktop More dropdown opens cleanly, avoids duplicating Members, and navigates on click
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'More pages' }).click();
    const moreMenu = page.getByRole('menu', { name: /More Guild Base pages/i });
    await expect(moreMenu).toBeVisible();
    await expect(moreMenu.getByText('Member Directory')).toHaveCount(0);
    await moreMenu.getByRole('menuitem', { name: /Ranks & Achievements/i }).click();
    await expect(page).toHaveURL(/#\/ranks/);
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

    const turnstileBox = await page.getByTestId('turnstile-container').boundingBox();
    expect(turnstileBox).not.toBeNull();
    expect(turnstileBox!.x).toBeGreaterThanOrEqual(0);
    expect(turnstileBox!.x + turnstileBox!.width).toBeLessThanOrEqual(390);
  });

  test('Global search Command Palette opens and handles empty search cleanly', async ({
    page,
  }) => {
    await page.goto(`${BASE}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Global search/i }).click();
    const dialog = page.getByRole('dialog', { name: /Global Guild Search/i });
    await expect(dialog).toBeVisible();

    const searchInput = dialog.getByPlaceholder(/Search quests, projects, members, events, or posts/i);
    await searchInput.fill('zzzz_none');
    await expect(dialog.getByText(/No matches found/i)).toBeVisible();
  });

  test('Auth callback error stays in Guild Base and renders an actionable alert', async ({
    page,
  }) => {
    await page.goto(
      `${BASE.replace(/#\/$/, '')}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`,
      { waitUntil: 'domcontentloaded' },
    );

    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Email link is invalid or has expired');
    const parsedUrl = new URL(page.url());
    expect(['127.0.0.1:4173', 'localhost:5173', 'pranavharshith.github.io']).toContain(
      parsedUrl.host,
    );
    expect(parsedUrl.hash).toBe('#/join');
  });
});
