import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { test, expect, serveFixture, readResults } from './fixtures';

const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/dark-page.html');
const RED = 'rgb(255, 0, 0)';
const GREEN = 'rgb(0, 128, 0)';

/** popup 作为独立页面打开，伪造活动标签页为 github.com，屏蔽刷新与消息 */
const openPopup = async (page: Page, extensionId: string) => {
  await page.addInitScript(() => {
    const fake = { id: 999, url: 'https://github.com/', active: true };
    chrome.tabs.query = () => Promise.resolve([fake] as never);
    chrome.tabs.reload = (() => Promise.resolve()) as never;
    chrome.tabs.sendMessage = (() => Promise.reject(new Error('no receiver'))) as never;
    window.close = () => {};
  });
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.waitForSelector('#site-host');
};

const loadDarkPage = async (page: Page, url: string) => {
  const body = await fs.promises.readFile(FIXTURE, 'utf8');
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body }));
  await page.goto(url);
  return readResults(page);
};

test('仅选定站点模式：只有用户开启的站点生效', async ({ context, serviceWorker, extensionId }) => {
  const popup = await context.newPage();
  await openPopup(popup, extensionId);

  // 切到「仅选定站点」：当前站点尚未开启
  await popup.click('#label-mode-chosen');
  await expect.poll(() => popup.textContent('#label-site')).toBe('Not turned on for this site');
  expect(await popup.isChecked('#site-toggle')).toBe(false);
  await expect
    .poll(() => serviceWorker.evaluate(() => chrome.storage.sync.get('siteMode')))
    .toMatchObject({ siteMode: 'chosen' });
  // 列表为空时不注册任何内容脚本
  await expect
    .poll(() => serviceWorker.evaluate(() => chrome.scripting.getRegisteredContentScripts()))
    .toHaveLength(0);

  // 开启当前站点 → 只注册到 github.com
  await popup.click('#site-toggle');
  await expect.poll(() => popup.textContent('#label-site')).toBe('Light mode applied');
  await expect
    .poll(() => serviceWorker.evaluate(() => chrome.storage.sync.get(['enabledSites', 'disabledSites'])))
    .toMatchObject({ enabledSites: ['github.com'] });
  await expect
    .poll(() =>
      serviceWorker.evaluate(async () =>
        (await chrome.scripting.getRegisteredContentScripts()).map((s) => s.matches),
      ),
    )
    .toEqual([['*://github.com/*'], ['*://github.com/*']]);

  const page = await context.newPage();
  // 未开启的站点保持原样
  const other = await loadDarkPage(page, 'http://alm-e2e.test/dark-page.html');
  expect(other.mediaRuleColor).toBe(RED);
  // 开启的站点变浅
  const chosen = await loadDarkPage(page, 'https://github.com/alm-e2e');
  expect(chosen.mediaRuleColor).toBe(GREEN);

  // 切回「所有站点」：开启列表保留，其他站点重新生效
  await popup.click('#label-mode-all');
  await expect.poll(() => popup.textContent('#label-site')).toBe('Light mode applied');
  await expect
    .poll(() =>
      serviceWorker.evaluate(async () =>
        (await chrome.scripting.getRegisteredContentScripts()).map((s) => s.matches),
      ),
    )
    .toEqual([['<all_urls>'], ['<all_urls>']]);
  const back = await loadDarkPage(page, 'http://alm-e2e.test/dark-page.html');
  expect(back.mediaRuleColor).toBe(GREEN);
});

test('切换到仅选定站点模式时，未开启的页面无刷新恢复原样', async ({ context, serviceWorker }) => {
  const page = await context.newPage();
  const url = await serveFixture(page, 'dark-page.html');
  await page.goto(url);
  expect((await readResults(page)).mediaRuleColor).toBe(GREEN);
  await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 42));

  const targetColor = `getComputedStyle(document.getElementById('media-target')).color`;
  await serviceWorker.evaluate(() => chrome.storage.sync.set({ siteMode: 'chosen' }));
  await page.waitForFunction(`${targetColor} === '${RED}'`);

  await serviceWorker.evaluate(() => chrome.storage.sync.set({ enabledSites: ['alm-e2e.test'] }));
  await page.waitForFunction(`${targetColor} === '${GREEN}'`);

  expect(await page.evaluate(() => (window as unknown as { __marker: number }).__marker)).toBe(42);
});
