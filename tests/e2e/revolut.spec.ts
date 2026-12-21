import { test, expect } from './fixtures';

// 模拟 Revolut 网页版的结构：<html> 和 React 内部包裹层各自带 data-theme="dark"，
// 配色变量按最近的 data-theme 生效；弹窗层在页面加载后才插入
const html = `<!doctype html><html data-theme="dark"><head><style>
  [data-theme="dark"] { --bg: #00010a; --fg: #ffffff; }
  [data-theme="light"] { --bg: #f7f7f7; --fg: #1f1f1f; }
  #page, #modal { background: var(--bg); color: var(--fg); }
</style></head><body>
  <div id="mount"><span data-theme="dark"><div id="page">Switch to the mobile app</div></span></div>
  <script>
    setTimeout(() => {
      const layer = document.createElement('div');
      layer.setAttribute('data-theme', 'dark');
      layer.innerHTML = '<div id="modal">Log out</div>';
      document.body.appendChild(layer);
    }, 100);
  </script>
</body></html>`;

const colors = () => {
  const style = (id: string) => getComputedStyle(document.getElementById(id)!);
  return { page: style('page').backgroundColor, modal: style('modal').backgroundColor, text: style('page').color };
};

test('Revolut 嵌套的 data-theme="dark" 改成浅色（含后插入的弹窗层），关闭后还原', async ({ context, serviceWorker }) => {
  const tab = await context.newPage();
  await tab.route('https://app.revolut.com/home', (route) => route.fulfill({ contentType: 'text/html', body: html }));

  await tab.goto('https://app.revolut.com/home');
  await tab.waitForSelector('#modal');
  await tab.waitForFunction(() => !document.querySelector('[data-theme="dark"]'));
  const light = await tab.evaluate(colors);
  expect(light.page).toBe('rgb(247, 247, 247)');
  expect(light.modal).toBe('rgb(247, 247, 247)');
  expect(light.text).toBe('rgb(31, 31, 31)');

  // 关闭开关 → 无刷新还原为站点原本的暗色
  await serviceWorker.evaluate(() => chrome.storage.sync.set({ isLightModeEnabled: false }));
  await tab.waitForFunction(() => !document.querySelector('[data-theme="light"]'));
  const dark = await tab.evaluate(colors);
  expect(dark.page).toBe('rgb(0, 1, 10)');
  expect(dark.modal).toBe('rgb(0, 1, 10)');
});

test('非 Revolut 站点的嵌套 data-theme="dark" 不受影响', async ({ context, serviceWorker: _ }) => {
  const tab = await context.newPage();
  await tab.route('http://alm-e2e.test/nested', (route) => route.fulfill({ contentType: 'text/html', body: html }));

  await tab.goto('http://alm-e2e.test/nested');
  await tab.waitForSelector('#modal');
  // <html> 由通用逻辑改写，确认内容脚本已生效
  await tab.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light');
  expect(await tab.locator('#mount > span').getAttribute('data-theme')).toBe('dark');
  expect((await tab.evaluate(colors)).page).toBe('rgb(0, 1, 10)');
});
