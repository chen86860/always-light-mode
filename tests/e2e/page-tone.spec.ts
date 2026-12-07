import { test, expect } from './fixtures';

// 只有深色：背景写死，没有任何主题切换
const darkOnly = `<!doctype html><html><head><style>
  body { margin: 0; background: #0b0d10; color: #eee; min-height: 100vh; }
</style></head><body><main>dark only</main></body></html>`;

// 跟随系统深色：插件中和媒体查询后应变浅
const followsSystem = `<!doctype html><html><head><style>
  body { margin: 0; background: #fff; color: #111; min-height: 100vh; }
  @media (prefers-color-scheme: dark) { body { background: #0b0d10; color: #eee; } }
</style></head><body><main>follows system</main></body></html>`;

// 浅色页面上有一块深色头图，不应被判为深色
const darkHero = `<!doctype html><html><head><style>
  body { margin: 0; background: #fff; min-height: 100vh; }
  .hero { height: 30vh; background: #000; }
</style></head><body><div class="hero"></div><main>light with dark hero</main></body></html>`;

const status = async (
  serviceWorker: import('@playwright/test').Worker,
  url: string,
): Promise<{ stillDark: boolean }> =>
  serviceWorker.evaluate(async (url) => {
    const [tab] = await chrome.tabs.query({ url });
    return chrome.tabs.sendMessage(tab.id!, 'alm-status', { frameId: 0 });
  }, url);

test('alm-status：只有深色的网站判为仍是深色，可切换的网站和局部深色区块不算', async ({ context, serviceWorker }) => {
  const cases = [
    ['dark-only', darkOnly, true],
    ['follows-system', followsSystem, false],
    ['dark-hero', darkHero, false],
  ] as const;

  for (const [name, body, expected] of cases) {
    const url = `http://alm-e2e.test/${name}`;
    const tab = await context.newPage();
    await tab.route(url, (route) => route.fulfill({ contentType: 'text/html', body }));
    await tab.goto(url);
    await tab.waitForFunction(() => document.getElementById('__always-light-mode__'));
    expect(await status(serviceWorker, url), name).toEqual({ stillDark: expected });
    await tab.close();
  }

  // 总开关关闭后不再判断（插件没在改写，深色是用户自己的选择）
  const url = 'http://alm-e2e.test/dark-only';
  const tab = await context.newPage();
  await tab.route(url, (route) => route.fulfill({ contentType: 'text/html', body: darkOnly }));
  await tab.goto(url);
  await tab.waitForFunction(() => document.getElementById('__always-light-mode__'));
  await serviceWorker.evaluate(() => chrome.storage.sync.set({ isLightModeEnabled: false }));
  await tab.waitForFunction(() => !document.getElementById('__always-light-mode__'));
  expect(await status(serviceWorker, url)).toEqual({ stillDark: false });
});
