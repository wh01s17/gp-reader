import { expect, test } from '@playwright/test';

test('search engines and link previews get what they need', async ({ page, request }) => {
  await page.goto('/');
  const content = (selector: string) => page.locator(selector).getAttribute('content');
  // El título no debe perderse cuando arranca la aplicación.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(/^GP Reader: .*Guitar Pro/);
  expect((await content('meta[name=description]'))?.length).toBeLessThan(160);

  const data = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? '',
  );
  const site = await page.locator('link[rel=canonical]').getAttribute('href');
  expect(data.url).toBe(site);
  expect(await content('meta[property="og:url"]')).toBe(site);

  const local = (url: string | null) => (url ?? '').replace(site ?? '', '/');
  const files = [
    local(await content('meta[property="og:image"]')),
    ...(await page
      .locator('link[rel~=icon]')
      .evaluateAll((all) => all.map((el) => el.getAttribute('href') ?? ''))),
  ];
  expect(files).toHaveLength(3);
  for (const file of files)
    expect((await request.get(file)).headers()['content-type'], file).toContain('image/');
  expect(await (await request.get('/robots.txt')).text()).toContain(`${site}sitemap.xml`);
  expect(await (await request.get('/sitemap.xml')).text()).toContain(`<loc>${site}</loc>`);
});
