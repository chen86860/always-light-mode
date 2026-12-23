import type { BrowserContext } from '@playwright/test';
import { test, expect } from './fixtures';

const INVERT = 'invert(1) hue-rotate(180deg)';

const page = (shell: string, body: string) => `<!doctype html><html><head><style>
  body { background: #020202; color: #fff; }
</style></head><body><div id="app-shell" class="application-container ${shell}">
  <img id="logo" src="/every-logo-white.svg"><img id="photo" src="/photo.jpg">
  <img id="icon" src="/onboarding/icons/every-agent.png">
  <section id="blue" class="bg-everyblue"><img id="blue-photo" src="/photo.jpg"></section>
  ${body}
</div></body></html>`;

const feature = (theme: string) =>
  page(
    'posts-show',
    `<div class="post" data-post-theme="${theme}"><section data-vc-hero="true">
      <img id="cover" src="/uploads/post/cover/1.jpg"><img id="avatar" src="/uploads/user/avatar/1.jpg">
    </section></div>`,
  );

const open = async (context: BrowserContext, url: string, html: string) => {
  const tab = await context.newPage();
  await tab.route(`${new URL(url).origin}/**`, (route) =>
    route.request().url() === url ? route.fulfill({ contentType: 'text/html', body: html }) : route.abort(),
  );
  await tab.goto(url);
  // 通用样式已注入，说明内容脚本已生效
  await tab.waitForSelector('#__always-light-mode__', { state: 'attached' });
  const filter = (selector: string) => tab.locator(selector).evaluate((el) => getComputedStyle(el).filter);
  return { tab, filter };
};

test('Every 深色特稿整页反色，照片和浅色区块保持原色，关闭后还原', async ({ context, serviceWorker }) => {
  const { tab, filter } = await open(context, 'https://every.to/vibe-check/post', feature('dark'));

  expect(await filter('html')).toBe(INVERT);
  for (const id of ['#photo', '#blue', '#avatar']) expect(await filter(id)).toBe(INVERT);
  // 白色图标、压着标题的头图跟着反色；浅色区块里的图片不重复反色
  for (const id of ['#logo', '#icon', '#cover', '#blue-photo']) expect(await filter(id)).toBe('none');

  await serviceWorker.evaluate(() => chrome.storage.sync.set({ isLightModeEnabled: false }));
  await expect.poll(() => filter('html')).toBe('none');
  expect(await filter('#photo')).toBe('none');
  await tab.close();
});

test('Every 首页等 bg-black 页面反色，自带浅色的页面和其他站点不受影响', async ({ context, serviceWorker: _ }) => {
  const home = await open(context, 'https://every.to/', page('static-home bg-black', ''));
  expect(await home.filter('html')).toBe(INVERT);

  const light = await open(context, 'https://every.to/vibe-check/light', feature('light'));
  expect(await light.filter('html')).toBe('none');
  expect(await light.filter('#photo')).toBe('none');

  const other = await open(context, 'http://alm-e2e.test/every', feature('dark'));
  expect(await other.filter('html')).toBe('none');
});
