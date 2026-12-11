import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

/** popup 作为独立页面打开时伪造活动标签页，并屏蔽会干扰测试的 tabs API */
const openPopup = async (page: Page, extensionId: string, { stillDark = false } = {}) => {
  await page.addInitScript((stillDark) => {
    const fake = { id: 999, url: 'https://github.com/', active: true };
    const w = window as unknown as { __opened: string | null; __reloaded: number[] };
    w.__opened = null;
    w.__reloaded = [];
    chrome.tabs.query = () => Promise.resolve([fake] as never);
    chrome.tabs.reload = ((id: number) => {
      w.__reloaded.push(id);
      return Promise.resolve();
    }) as never;
    // 只模拟 alm-status 应答；ping 仍按"脚本不在"处理
    chrome.tabs.sendMessage = ((_id: number, message: string) =>
      message === 'alm-status'
        ? Promise.resolve({ stillDark })
        : Promise.reject(new Error('no receiver'))) as never;
    chrome.tabs.create = ((opts: { url: string }) => {
      w.__opened = opts.url;
      return Promise.resolve({});
    }) as never;
    window.close = () => {};
  }, stillDark);
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.waitForSelector('#site-host');
};

const readState = (page: Page) =>
  page.evaluate(() => ({
    globalChecked: (document.getElementById('global-toggle') as HTMLInputElement).checked,
    siteChecked: (document.getElementById('site-toggle') as HTMLInputElement).checked,
    siteHost: document.getElementById('site-host')?.textContent,
    siteLabel: document.getElementById('label-site')?.textContent,
    panelOff: document.getElementById('panel')?.classList.contains('off'),
  }));

test('开关状态机：总开关联动站点开关，排除站点写入存储', async ({ context, serviceWorker, extensionId }) => {
  const page = await context.newPage();
  await openPopup(page, extensionId);

  expect(await readState(page)).toMatchObject({
    globalChecked: true,
    siteChecked: true,
    siteHost: 'github.com',
    panelOff: false,
  });

  // 总开关关闭 → 站点开关也显示关闭
  await page.click('#global-toggle');
  await expect.poll(async () => (await readState(page)).siteChecked).toBe(false);
  expect(await readState(page)).toMatchObject({ panelOff: true, siteLabel: 'Light mode is off' });

  // 恢复 → 站点开关回到开启
  await page.click('#global-toggle');
  await expect.poll(async () => (await readState(page)).siteChecked).toBe(true);

  // 排除当前站点
  await page.click('#site-toggle');
  await expect.poll(async () => (await readState(page)).siteLabel).toContain('excluded');
  await expect
    .poll(() => serviceWorker.evaluate(() => chrome.storage.sync.get('disabledSites')))
    .toMatchObject({ disabledSites: ['github.com'] });

  // 恢复站点
  await page.click('#site-toggle');
  await expect
    .poll(() => serviceWorker.evaluate(() => chrome.storage.sync.get('disabledSites')))
    .toMatchObject({ disabledSites: [] });
});

const openedUrl = async (page: Page) => {
  const url = await page.evaluate(() => (window as unknown as { __opened: string | null }).__opened);
  return url ? new URL(url) : null;
};

test('反馈入口打开官网反馈页，带上版本、语言与当前网站', async ({ context, serviceWorker, extensionId }) => {
  // 排除当前站点后，底部入口是普通的「发送反馈」，点击直接跳转
  await serviceWorker.evaluate(() => chrome.storage.sync.set({ disabledSites: ['github.com'] }));
  const page = await context.newPage();
  await openPopup(page, extensionId);

  expect(await page.textContent('#label-feedback')).toBe('Send feedback');
  await page.click('#feedback-toggle');
  const url = await openedUrl(page);
  expect(url?.origin + url!.pathname).toBe('https://always-light-mode.emmmm.dev/feedback');
  expect(url?.searchParams.get('v')).toMatch(/^[\d.]+$/);
  expect(url?.searchParams.get('lang')).toBeTruthy();
  expect(url?.searchParams.get('site')).toBe('https://github.com/');
  expect(url?.searchParams.has('reason')).toBe(false);
});

test('站点没有浅色版本：不再显示已应用，给出报告此网站入口', async ({ context, serviceWorker, extensionId }) => {
  void serviceWorker;
  const page = await context.newPage();
  await openPopup(page, extensionId, { stillDark: true });

  await expect.poll(() => page.textContent('#label-site')).toBe('This site has no light version');
  expect(await page.isVisible('#report-site')).toBe(true);
  await page.click('#report-site');
  const url = await openedUrl(page);
  expect(url?.searchParams.get('reason')).toBe('noEffect');
  expect(url?.searchParams.get('site')).toBe('https://github.com/');
});

test('页面正常变浅时显示已应用，不出现报告入口', async ({ context, serviceWorker, extensionId }) => {
  void serviceWorker;
  const page = await context.newPage();
  await openPopup(page, extensionId);

  expect(await page.textContent('#label-site')).toBe('Light mode applied');
  expect(await page.isVisible('#report-site')).toBe(false);
});

test('页面异常入口：底部展开后一键关闭本站、强制刷新，再引导报告问题', async ({ context, serviceWorker, extensionId }) => {
  const page = await context.newPage();
  await openPopup(page, extensionId);

  // 站点可关闭时，底部入口是「页面显示异常？」而不是「邮件反馈」
  expect(await page.textContent('#label-feedback')).toBe('Page looks broken?');
  expect(await page.evaluate(() => document.querySelector('.feedback')?.classList.contains('open'))).toBe(false);
  // 收起时展开区 inert，被裁掉的按钮不能被 Tab 到；入口带 aria-expanded
  const feedbackA11y = () =>
    page.evaluate(() => ({
      inert: (document.getElementById('feedback-body') as HTMLElement).inert,
      expanded: document.getElementById('feedback-toggle')?.getAttribute('aria-expanded'),
    }));
  expect(await feedbackA11y()).toEqual({ inert: true, expanded: 'false' });
  await page.click('#feedback-toggle');
  expect(await feedbackA11y()).toEqual({ inert: false, expanded: 'true' });
  await page.click('#turn-off-site');

  await expect
    .poll(() => serviceWorker.evaluate(() => chrome.storage.sync.get('disabledSites')))
    .toMatchObject({ disabledSites: ['github.com'] });
  expect(await page.evaluate(() => (window as unknown as { __reloaded: number[] }).__reloaded)).toEqual([999]);
  expect(await readState(page)).toMatchObject({ siteChecked: false });
  expect(await page.isVisible('#turn-off-site')).toBe(false);
  // 关闭后收起展开区，底部回到「发送反馈」按钮，不再露出「报告问题」
  expect(await page.textContent('#label-feedback')).toBe('Send feedback');
  expect(await page.evaluate(() => document.querySelector('.feedback')?.classList.contains('open'))).toBe(false);
  expect(await page.isVisible('#report-problem')).toBe(false);
  // 入口变回直接跳转，不再是展开开关
  expect(await feedbackA11y()).toEqual({ inert: true, expanded: null });
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('feedback-toggle');

  await page.click('#feedback-toggle');
  const url = await openedUrl(page);
  expect(url?.searchParams.get('site')).toBe('https://github.com/');
});

test('页面异常入口：展开后点「报告问题」带上 broke 原因', async ({ context, serviceWorker, extensionId }) => {
  void serviceWorker;
  const page = await context.newPage();
  await openPopup(page, extensionId);

  await page.click('#feedback-toggle');
  await page.click('#report-problem');
  const url = await openedUrl(page);
  expect(url?.searchParams.get('reason')).toBe('broke');
  expect(url?.searchParams.get('site')).toBe('https://github.com/');
});
