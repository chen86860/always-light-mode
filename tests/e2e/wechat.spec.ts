import { test, expect } from './fixtures';

// 模拟公众号文章：暗色规则只在 res.wx.qq.com 的跨域样式表里（CDN 返回 ACAO: *）
const PAGE = `<!doctype html><html><head>
<link rel="stylesheet" href="https://res.wx.qq.com/test/article.css">
</head><body><p id="text">正文</p></body></html>`;

const CSS = `
  body { background: #fff; color: #191919; }
  @media (prefers-color-scheme: dark) {
    body { background: #191919; color: rgba(255, 255, 255, 0.8); }
  }
`;

test('公众号文章跨域样式表里的暗色规则被中和，关闭后还原', async ({ context, serviceWorker }) => {
  const tab = await context.newPage();
  await tab.route('https://res.wx.qq.com/test/article.css', (route) =>
    route.fulfill({ contentType: 'text/css', headers: { 'Access-Control-Allow-Origin': '*' }, body: CSS }),
  );
  await tab.route('https://mp.weixin.qq.com/s/test', (route) => route.fulfill({ contentType: 'text/html', body: PAGE }));

  await tab.goto('https://mp.weixin.qq.com/s/test');
  await tab.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)');
  expect(await tab.evaluate(() => getComputedStyle(document.body).color)).toBe('rgb(25, 25, 25)');

  // 原 <link> 补上 crossorigin 后以 CORS 模式重新加载，没有额外插入克隆
  expect(await tab.locator('link[rel="stylesheet"]').count()).toBe(1);
  expect(await tab.locator('link[rel="stylesheet"]').getAttribute('crossorigin')).toBe('anonymous');

  // 关闭开关 → 还原暗色规则，恢复站点暗色
  await serviceWorker.evaluate(() => chrome.storage.sync.set({ isLightModeEnabled: false }));
  await tab.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(25, 25, 25)');
});

test('CDN 不支持 CORS 时回退为原样加载，样式不丢', async ({ context }) => {
  const tab = await context.newPage();
  // 不带 Access-Control-Allow-Origin：CORS 请求失败，应去掉 crossorigin 重新按原样加载
  await tab.route('https://res.wx.qq.com/test/article.css', (route) =>
    route.fulfill({ contentType: 'text/css', body: CSS }),
  );
  await tab.route('https://mp.weixin.qq.com/s/test', (route) => route.fulfill({ contentType: 'text/html', body: PAGE }));

  await tab.goto('https://mp.weixin.qq.com/s/test');
  await tab.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(25, 25, 25)');
  expect(await tab.locator('link[rel="stylesheet"]').getAttribute('crossorigin')).toBeNull();
});
