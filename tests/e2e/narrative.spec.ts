/** Scroll scenes of the Private AI narrative: the room, the sideways gallery, the deck, and the static fallback. */
import { expect, test, type Page } from '@playwright/test';

const pinTo = (page: Page, sel: string, f: number): Promise<void> => page.evaluate(([s, k]) => {
  const r = document.querySelector(s as string)!.getBoundingClientRect();
  window.scrollTo(0, r.top + window.scrollY + (r.height - window.innerHeight) * (k as number));
}, [sel, f] as const);
const left = (page: Page, sel: string): Promise<number> => page.locator(sel).evaluate((e) => e.getBoundingClientRect().left);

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
    // The gallery travels sideways until the last card is fully visible.
    await pinTo(page, '.work__pin', 0);
    await expect.poll(() => left(page, '.wl--d')).toBeGreaterThan(w);
    await pinTo(page, '.work__pin', 1);
    await expect(page.locator('.wl--d')).toBeInViewport({ ratio: 0.99 });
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
  await expect(page.locator('.work__stick')).toHaveCSS('position', 'static');
  await expect(page.locator('.priv__foot')).toHaveCSS('opacity', '1');
});
