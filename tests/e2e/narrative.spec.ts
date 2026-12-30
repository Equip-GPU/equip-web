/** Scroll scenes of the Private AI narrative: the room, the deck, and the static fallback. */
import { expect, test, type Page } from '@playwright/test';

const pinTo = (page: Page, sel: string, f: number): Promise<void> => page.evaluate(([s, k]) => {
  const r = document.querySelector(s as string)!.getBoundingClientRect();
  window.scrollTo(0, r.top + window.scrollY + (r.height - window.innerHeight) * (k as number));
}, [sel, f] as const);

for (const [w, h] of [[1366, 640], [1440, 900]] as const) {
  test(`pinned scenes run at ${w}x${h}`, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('equip-skip-intro', '1'));
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/');
    await expect(page.locator('#private')).toHaveCSS('clip-path', /polygon/);
    // The nav labels stay on one line.
    expect(await page.locator('.nav__links a[href="#private"]').evaluate((e) => e.getBoundingClientRect().height < 50)).toBe(true);
    // The room opens and its call to action ends up on screen.
    await pinTo(page, '.priv__pin', 1);
    await expect(page.locator('.priv__foot')).toHaveCSS('opacity', '1');
    await expect(page.locator('.priv__foot .btn')).toBeInViewport({ ratio: 1 });
    // The corridor drawing sits exactly in the middle of its frame.
    const off = await page.locator('.wl--d .plate').evaluate((f) => {
      const v = f.querySelector('svg')!.getBoundingClientRect(); const b = f.getBoundingClientRect();
      return Math.abs(v.left + v.width / 2 - (b.left + b.width / 2));
    });
    expect(off).toBeLessThan(1);
  });
}

test('keyboard focus opens the closed room', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('equip-skip-intro', '1'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await pinTo(page, '.priv__pin', 0);
  await page.locator('.priv__foot .btn').focus();
  await expect(page.locator('.priv__foot')).toHaveCSS('opacity', '1');
});

test('reduced motion shows every state stacked and settled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.priv__stick')).toHaveCSS('position', 'static');
  await expect(page.locator('.priv__foot')).toHaveCSS('opacity', '1');
});
