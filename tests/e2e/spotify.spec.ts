import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

// 模拟 Spotify 的结构：配色变量只定义在主题类下，两个类都没有时变量失效、按钮变透明
const html = `<!doctype html><html class="encore-dark-theme encore-layout-themes"><head><style>
  .encore-dark-theme { --bg: #121212; --button: #1ed760; --fg: #ffffff; }
  .encore-light-theme { --bg: #ffffff; --button: #1ed760; --fg: #000000; }
  body { background: var(--bg); color: var(--fg); }
  button { background: var(--button); }
  a { color: var(--fg); }
</style></head><body><button id="go">Continue</button>
  <a href="/en/login/apple?flow_ctx=1"><svg viewBox="0 0 24 24"><path fill="white" d="M0 0h24v24H0z"></path></svg></a>
</body></html>`;

const open = async (tab: Page, url: string) => {
  await tab.route(url, (route) => route.fulfill({ contentType: 'text/html', body: html }));
  await tab.goto(url);
  // 通用样式已注入，说明内容脚本已生效
  await tab.waitForSelector('#__always-light-mode__', { state: 'attached' });
};

const colors = () => ({
  bg: getComputedStyle(document.body).backgroundColor,
  button: getComputedStyle(document.getElementById('go')!).backgroundColor,
  apple: getComputedStyle(document.querySelector('path')!).fill,
});

const DARK = { bg: 'rgb(18, 18, 18)', button: 'rgb(30, 215, 96)', apple: 'rgb(255, 255, 255)' };
const LIGHT = { bg: 'rgb(255, 255, 255)', button: 'rgb(30, 215, 96)', apple: 'rgb(0, 0, 0)' };

for (const path of ['/en/login', '/en/v2/login/phone', '/zh-TW/login']) {
  test(`Spotify 登录页 ${path} 切换到自带的浅色主题，关闭后还原`, async ({ context, serviceWorker }) => {
    const tab = await context.newPage();
    await open(tab, `https://accounts.spotify.com${path}`);
    expect(await tab.evaluate(colors)).toEqual(LIGHT);

    // 页面脚本重新写入深色类时也要跟上
    await tab.evaluate(() => { document.documentElement.className = 'encore-dark-theme'; });
    await expect.poll(() => tab.evaluate(colors)).toEqual(LIGHT);

    await serviceWorker.evaluate(() => chrome.storage.sync.set({ isLightModeEnabled: false }));
    await expect.poll(() => tab.evaluate(colors)).toEqual(DARK);
  });
}

for (const url of [
  'https://www.spotify.com/us/signup',
  'https://accounts.spotify.com/en/password-reset',
]) {
  test(`Spotify 没有浅色主题的页面保持原样：${url}`, async ({ context, serviceWorker: _ }) => {
    const tab = await context.newPage();
    await open(tab, url);
    await expect(tab.locator('html')).toHaveClass('encore-dark-theme encore-layout-themes');
    expect(await tab.evaluate(colors)).toEqual(DARK);
  });
}

// 模拟播放器：深色写死，含图片、绿色播放按钮、模态框；用截图取像素，滤镜效果只有渲染结果里才看得到
const COVER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="#808080"/><rect width="50" height="25" fill="#202020"/></svg>')}`;
const player = `<!doctype html><html class="encore-dark-theme"><head><style>
  html, body { margin: 0; background: #121212; min-height: 100vh; }
  img, button { position: absolute; top: 0; width: 50px; height: 50px; border: 0; padding: 0; }
  #cover { left: 0; } #play { left: 100px; background: #202020; }
  dialog { margin: 0; padding: 0; border: 0; inset: 200px auto auto 0; width: 100px; height: 100px; background: #121212; }
  dialog::backdrop { background: transparent; }
</style></head><body><img id="cover" src='${COVER}'><button id="play" data-testid="play-button"></button>
<dialog><img src='${COVER}'></dialog></body></html>`;

/** 截图后在页面外的空白页里解码，返回各坐标的亮度（0-255） */
const grayAt = async (tab: Page, points: [number, number][]) => {
  const png = (await tab.screenshot()).toString('base64');
  const helper = await tab.context().newPage();
  const values = await helper.evaluate(async ({ png, points }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    return points.map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[1]);
  }, { png, points });
  await helper.close();
  return values;
};

const POINTS: [number, number][] = [[400, 400], [25, 10], [125, 25]]; // 页面底色、封面上半、播放按钮

test('Spotify 播放器整页反色成浅色，封面和播放按钮保持原色，关闭后还原', async ({ context, serviceWorker }) => {
  const url = 'https://open.spotify.com/';
  const tab = await context.newPage();
  await tab.route(url, (route) => route.fulfill({ contentType: 'text/html', body: player }));
  await tab.goto(url);
  await tab.waitForSelector('#__always-light-mode-spotify__', { state: 'attached' });

  const [page, cover, play] = await grayAt(tab, POINTS);
  expect(page).toBeGreaterThan(220);
  expect(Math.abs(cover - 0x20)).toBeLessThan(6);
  expect(Math.abs(play - 0x20)).toBeLessThan(6);

  // popup 不应提示"仍是深色"
  const status = await serviceWorker.evaluate(async () => {
    const [t] = await chrome.tabs.query({ url: 'https://open.spotify.com/' });
    return chrome.tabs.sendMessage(t.id!, 'alm-status', { frameId: 0 });
  });
  expect(status).toEqual({ stillDark: false });

  // 模态框在顶层渲染，不受根元素滤镜影响：里面的图片不能变成负片
  await tab.evaluate(() => document.querySelector('dialog')!.showModal());
  const [modalImg] = await grayAt(tab, [[25, 210]]);
  expect(Math.abs(modalImg - 0x20)).toBeLessThan(6);
  await tab.evaluate(() => document.querySelector('dialog')!.close());

  await serviceWorker.evaluate(() => chrome.storage.sync.set({ isLightModeEnabled: false }));
  await expect.poll(async () => (await grayAt(tab, POINTS))[0]).toBeLessThan(30);
});

test('嵌在其他网站里的 Spotify 播放器不反色', async ({ context, serviceWorker: _ }) => {
  const tab = await context.newPage();
  const embed = 'https://open.spotify.com/embed/track/1';
  await tab.route(embed, (route) => route.fulfill({ contentType: 'text/html', body: player }));
  await tab.route('http://alm-e2e.test/host', (route) =>
    route.fulfill({ contentType: 'text/html', body: `<!doctype html><iframe src="${embed}"></iframe>` }));
  await tab.goto('http://alm-e2e.test/host');
  const frame = tab.frame({ url: embed })!;
  await frame.waitForSelector('#__always-light-mode__', { state: 'attached' });
  expect(await frame.evaluate(() => getComputedStyle(document.documentElement).filter)).toBe('none');
});

test('非 Spotify 站点的 encore-dark-theme 仍由通用逻辑移除', async ({ context, serviceWorker: _ }) => {
  const tab = await context.newPage();
  await open(tab, 'http://alm-e2e.test/encore');
  await expect(tab.locator('html')).toHaveClass('encore-layout-themes');
});
