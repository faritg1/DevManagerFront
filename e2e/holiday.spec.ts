import { expect, test, type Page } from '@playwright/test';
import { mockApi, signIn } from './mockApi';

const SNOW = '[data-holiday-snow]';
const HAT = '[data-holiday-hat]';

/** The season is read from the clock of the browser, so each test pins it. */
const at = (page: Page, isoLocal: string) => page.clock.setFixedTime(new Date(isoLocal));

test.describe('holiday decoration', () => {
    test('in December the login shows the hat on the logo and the snow, and the form still works', async ({ page }) => {
        await at(page, '2026-12-10T12:00:00');
        await mockApi(page);
        await page.goto('/#/');

        await expect(page.locator(SNOW)).toBeAttached();
        await expect(page.locator(HAT).first()).toBeAttached();
        // Decoration only: nothing to read, nothing to click
        await expect(page.locator(SNOW)).toHaveAttribute('aria-hidden', 'true');
        await expect(page.locator(SNOW)).toHaveCSS('pointer-events', 'none');

        await page.getByLabel('Email Corporativo').fill('ana@coop.co');
        await page.getByLabel('Contraseña', { exact: true }).fill('Password123!');
        await page.getByRole('button', { name: 'Iniciar Sesión' }).click();
        await expect(page).toHaveURL(/#\/dashboard/);
        await expect(page.locator(HAT).first()).toBeAttached();
    });

    for (const [name, moment, shown] of [
        ['the first minute of December', '2026-12-01T00:00:30', true],
        ['the last minute of December', '2026-12-31T23:59:30', true],
        ['the last minute of November', '2026-11-30T23:59:30', false],
        ['the first minute of January', '2027-01-01T00:00:30', false],
        ['July', '2026-07-15T12:00:00', false],
    ] as const) {
        test(`${name}: decoration ${shown ? 'on' : 'off'}`, async ({ page }) => {
            await at(page, moment);
            await mockApi(page);
            await page.goto('/#/');
            await expect(page.getByRole('button', { name: 'Iniciar Sesión' })).toBeVisible();

            await expect(page.locator(SNOW)).toHaveCount(shown ? 1 : 0);
            await expect(page.locator(HAT)).toHaveCount(shown ? 1 : 0);
        });
    }

    test('the switch in settings turns it off, and it stays off after a reload', async ({ page }) => {
        await at(page, '2026-12-10T12:00:00');
        await mockApi(page);
        await signIn(page);
        await page.goto('/#/settings');

        const toggle = page.getByRole('switch', { name: 'Decoración navideña' });
        await expect(toggle).toHaveAttribute('aria-checked', 'true');
        await expect(page.locator(SNOW)).toHaveCount(1);

        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-checked', 'false');
        await expect(page.locator(SNOW)).toHaveCount(0);
        await expect(page.locator(HAT)).toHaveCount(0);

        await page.reload();
        await expect(page.getByRole('switch', { name: 'Decoración navideña' })).toHaveAttribute('aria-checked', 'false');
        await expect(page.locator(SNOW)).toHaveCount(0);

        await page.getByRole('switch', { name: 'Decoración navideña' }).click();
        await expect(page.locator(SNOW)).toHaveCount(1);
    });

    test('outside December the settings do not offer the switch', async ({ page }) => {
        await at(page, '2026-07-15T12:00:00');
        await mockApi(page);
        await signIn(page);
        await page.goto('/#/settings');

        await expect(page.getByRole('switch', { name: 'Barra lateral compacta' })).toBeVisible();
        await expect(page.getByRole('switch', { name: 'Decoración navideña' })).toHaveCount(0);
    });

    test('with reduced motion the snow does not fall, and the hat stays', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await at(page, '2026-12-10T12:00:00');
        await mockApi(page);
        await page.goto('/#/');

        await expect(page.locator(HAT).first()).toBeAttached();
        await expect(page.locator(SNOW)).toBeHidden();
    });

    test('the snow adds no scroll at phone width', async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 740 });
        await at(page, '2026-12-10T12:00:00');
        await mockApi(page);
        await page.goto('/#/');
        await expect(page.locator(SNOW)).toBeAttached();

        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1 || document.body.scrollHeight === document.documentElement.scrollHeight)).toBe(true);
    });
});
