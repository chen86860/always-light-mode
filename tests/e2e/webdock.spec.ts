import { test, expect } from './fixtures';

// 模拟 Webdock 控制台的结构：:root 只有一套深色变量，正文颜色走 --color-white
const html = `<!doctype html><html data-theme="dark"><head><style>
  :root {
    --color-white: #fff; --color-neutral-15: #ffffff26;
    --color-background: #05070a; --color-card: #0a0f0eb3;
    --color-success: #22c55e; --color-primary-button: #0b8a4e;
  }
  body { background: var(--color-background); color: var(--color-white); }
  .bg-card { background-color: var(--color-card); }
  .bg-neutral-15 { background-color: var(--color-neutral-15); }
  .bg-primary-button { background-color: var(--color-primary-button); }
  .text-white { color: var(--color-white); }
  .text-success { color: var(--color-success); }
</style></head><body>
  <img id="logo" src="/app/images/legacy/logo-text-dark.svg">
  <div class="bg-card"><span id="title">Welcome</span><a id="link" class="text-success">View all</a></div>
  <button id="primary" class="bg-primary-button text-white">Create Server</button>
  <a id="secondary" class="bg-neutral-15 text-white">Manage</a>
</body></html>`;

const snapshot = () => {
  const style = (id: string) => getComputedStyle(document.getElementById(id)!);
  return {
    bodyBg: getComputedStyle(document.body).backgroundColor,
    title: style('title').color,
    link: style('link').color,
    primary: style('primary').color,
    secondary: style('secondary').color,
    logo: style('logo').content,
  };
};

test('Webdock 控制台套用浅色变量，实色按钮保持白字，关闭后还原', async ({ context, serviceWorker }) => {
  const tab = await context.newPage();
  await tab.route('https://app.webdock.io/app/images/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }),
  );
  await tab.route('https://app.webdock.io/app/dashboard', (route) =>
    route.fulfill({ contentType: 'text/html', body: html }),
  );

  await tab.goto('https://app.webdock.io/app/dashboard');
  await tab.waitForFunction(() => document.getElementById('__always-light-mode-webdock__'));
  const light = await tab.evaluate(snapshot);
  expect(light.bodyBg).toBe('rgb(246, 247, 249)');
  expect(light.title).toBe('rgb(17, 22, 28)');
  expect(light.link).toBe('rgb(21, 128, 61)');
  expect(light.primary).toBe('rgb(255, 255, 255)');
  expect(light.secondary).toBe('rgb(17, 22, 28)');
  expect(light.logo).toContain('/app/images/legacy/logo-text.svg');

  // 关闭开关 → 无刷新还原为站点原本的暗色
  await serviceWorker.evaluate(() => chrome.storage.sync.set({ isLightModeEnabled: false }));
  await tab.waitForFunction(() => !document.getElementById('__always-light-mode-webdock__'));
  const dark = await tab.evaluate(snapshot);
  expect(dark.bodyBg).toBe('rgb(5, 7, 10)');
  expect(dark.title).toBe('rgb(255, 255, 255)');
});
