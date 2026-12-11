import {
  lightModeEnabledStorage,
  disabledSitesStorage,
  siteModeStorage,
  enabledSitesStorage,
  type SiteMode,
} from '../utils/storage';
import { syncContentScripts, updateIcon, getHostname, isBuiltinExcluded } from '../utils/registration';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const panel = $('panel');
const siteRow = $('site-row');
const siteLabel = $('label-site');
const globalToggle = $<HTMLInputElement>('global-toggle');
const siteToggle = $<HTMLInputElement>('site-toggle');
const turnOffSite = $<HTMLButtonElement>('turn-off-site');
const reportSite = $<HTMLButtonElement>('report-site');
const reportProblem = $<HTMLButtonElement>('report-problem');
const feedbackSection = document.querySelector('.feedback') as HTMLElement;
const feedbackToggle = $<HTMLButtonElement>('feedback-toggle');
const feedbackBody = $('feedback-body');
const modeInputs = [...document.querySelectorAll<HTMLInputElement>('input[name="mode"]')];

const t = (key: string) => browser.i18n.getMessage(key as Parameters<typeof browser.i18n.getMessage>[0]);

const applyTexts = () => {
  $('label-app').textContent = t('appName');
  $('label-global').textContent = t('forceLight');
  $('label-feedback').textContent = t('feedback');
  $('label-sponsor').textContent = t('sponsor');
  $('label-mode-all').textContent = t('modeAll');
  $('label-mode-chosen').textContent = t('modeChosen');
  $('mode-group').setAttribute('aria-label', t('modeLabel'));
  turnOffSite.textContent = t('turnOffSite');
  reportProblem.textContent = t('reportProblem');
  $('label-report-site').textContent = t('reportSite');
  document.title = t('appName');
};

/**
 * 展开区收起时设为 inert：被裁掉的按钮不能再被 Tab 到或被读屏读到。
 * 只有入口作为展开开关（本站可关闭）时才带 aria-expanded，直接跳官网时不带。
 */
const syncFeedbackA11y = () => {
  const open = feedbackSection.classList.contains('open');
  feedbackBody.inert = !open;
  if (feedbackSection.classList.contains('can-turn-off')) {
    feedbackToggle.setAttribute('aria-expanded', String(open));
  } else {
    feedbackToggle.removeAttribute('aria-expanded');
  }
};

const FEEDBACK_URL = 'https://always-light-mode.emmmm.dev/feedback';
const SPONSOR_URL = 'https://buy.stripe.com/9B6cN4dL4g3mcuS5B3gQE07';

type FeedbackReason = 'broke' | 'noEffect';

/**
 * 反馈统一交给官网表单（Turnstile 防刷，用户可选填邮箱以便回复）。
 * popup 本身不提交：Turnstile 不支持 chrome-extension:// 页面，而 mailto 依赖本地邮件客户端。
 */
const openFeedback = async (site?: string, reason?: FeedbackReason) => {
  const params = new URLSearchParams({
    v: browser.runtime.getManifest().version,
    lang: browser.i18n.getUILanguage(),
  });
  if (reason) params.set('reason', reason);
  if (site) params.set('site', site);
  await browser.tabs.create({ url: `${FEEDBACK_URL}?${params}` });
  window.close();
};

const getActiveTab = async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab;
};

/** 探测当前页是否已注入内容脚本（已注入则 storage watch 会无刷新生效） */
const hasContentScript = async (tabId?: number) => {
  if (!tabId) return false;
  try {
    const pong = await Promise.race([
      browser.tabs.sendMessage(tabId, 'alm-ping'),
      new Promise((resolve) => setTimeout(() => resolve(null), 300)),
    ]);
    return pong === 'alm-pong';
  } catch {
    return false;
  }
};

/** 询问顶层页面改写后是否仍是深色；脚本不在或超时都按"否"处理 */
const isStillDark = async (tabId?: number) => {
  if (!tabId) return false;
  try {
    const status = await Promise.race([
      browser.tabs.sendMessage(tabId, 'alm-status', { frameId: 0 }),
      new Promise((resolve) => setTimeout(() => resolve(null), 300)),
    ]);
    return (status as { stillDark?: boolean } | null)?.stillDark === true;
  } catch {
    return false;
  }
};

/** 只有"需要生效但脚本不在页面里"时才刷新（例如加载时被排除、现在重新启用） */
const reloadIfNeeded = async (tabId: number | undefined, shouldBeOn: boolean) => {
  if (!tabId || !shouldBeOn) return;
  if (!(await hasContentScript(tabId))) {
    await browser.tabs.reload(tabId);
  }
};

const main = async () => {
  applyTexts();

  const tab = await getActiveTab();
  const host = getHostname(tab?.url);
  // 只带 http(s) 页面的 URL，chrome:// 等内部页不带
  const siteUrl = host ? tab?.url : undefined;
  const isEnabled = await lightModeEnabledStorage.getValue();
  let mode = await siteModeStorage.getValue();

  // 内置黑名单站点固定为排除，站点开关不可操作
  const builtinExcluded = host ? isBuiltinExcluded(host) : false;
  // excluded：当前站点在当前模式下不生效（all 模式在排除列表里，chosen 模式不在开启列表里）
  const isExcluded = async (m: SiteMode) => {
    if (!host) return false;
    if (builtinExcluded) return true;
    return m === 'chosen'
      ? !(await enabledSitesStorage.getValue()).includes(host)
      : (await disabledSitesStorage.getValue()).includes(host);
  };
  let excluded = await isExcluded(mode);
  let stillDark = false;
  globalToggle.checked = isEnabled;
  for (const input of modeInputs) input.checked = input.value === mode;

  // 站点开关反映实际生效状态：总开关关闭时它也显示为关闭
  const render = () => {
    const enabled = globalToggle.checked;
    panel.classList.toggle('off', !enabled);
    if (!host) return;
    const applied = enabled && !excluded;
    // 已启用但页面仍是深色：网站没有浅色版本，不能再显示"已应用"
    const noLight = applied && stillDark;
    siteToggle.checked = applied;
    // 排除是站点自身的持久状态，优先于总开关提示
    siteLabel.textContent = excluded
      ? mode === 'chosen' && !builtinExcluded
        ? t('siteNotChosen')
        : t('siteExcluded')
      : !enabled
        ? t('siteOff')
        : noLight
          ? t('siteNoLight')
          : t('siteApplied');
    siteLabel.classList.toggle('applied', applied && !noLight);
    siteLabel.classList.toggle('warn', noLight);
    reportSite.hidden = !noLight;
    // 当前站点可关闭时，底部入口变为「页面显示异常？」，展开后首个动作是一键关闭
    feedbackSection.classList.toggle('can-turn-off', applied);
    $('label-feedback').textContent = applied ? t('siteBroken') : t('feedback');
    turnOffSite.hidden = !applied;
    syncFeedbackA11y();
  };

  if (host) {
    $('site-host').textContent = host;
    if (builtinExcluded) siteRow.classList.add('unavailable');
  } else {
    $('site-host').textContent = t('unsupportedPage');
    siteLabel.textContent = '';
    siteRow.classList.add('unavailable');
    siteToggle.checked = false;
  }

  render();

  // 底部入口：可关闭本站时展开问题面板，否则直接去官网反馈页
  feedbackToggle.addEventListener('click', () => {
    if (!feedbackSection.classList.contains('can-turn-off') && !feedbackSection.classList.contains('open')) {
      void openFeedback(siteUrl);
      return;
    }
    feedbackSection.classList.toggle('open');
    syncFeedbackA11y();
  });
  reportProblem.addEventListener('click', () => openFeedback(siteUrl, 'broke'));
  reportSite.addEventListener('click', () => openFeedback(siteUrl, 'noEffect'));
  $<HTMLAnchorElement>('sponsor-link').href = SPONSOR_URL;

  globalToggle.addEventListener('change', async () => {
    render();
    await lightModeEnabledStorage.setValue(globalToggle.checked);
    await syncContentScripts();
    await updateIcon();
    await reloadIfNeeded(tab?.id, globalToggle.checked && !excluded);
  });

  // 把当前站点写进当前模式对应的列表：all 模式写排除列表，chosen 模式写开启列表
  const saveExcluded = async () => {
    if (!host) return;
    const list = mode === 'chosen' ? enabledSitesStorage : disabledSitesStorage;
    const add = mode === 'chosen' ? !excluded : excluded;
    const sites = await list.getValue();
    await list.setValue(add ? [...new Set([...sites, host])] : sites.filter((site: string) => site !== host));
    await syncContentScripts();
  };

  for (const input of modeInputs) {
    input.addEventListener('change', async () => {
      mode = input.value as SiteMode;
      excluded = await isExcluded(mode);
      render();
      await siteModeStorage.setValue(mode);
      await syncContentScripts();
      await reloadIfNeeded(tab?.id, globalToggle.checked && !excluded);
    });
  }

  siteToggle.addEventListener('change', async () => {
    if (!host) return;
    excluded = !siteToggle.checked;
    render();
    await saveExcluded();
    await reloadIfNeeded(tab?.id, globalToggle.checked && !excluded);
  });

  // 页面被弄坏时：排除本站并强制刷新（MAIN world 补丁已打在页面上，只有刷新才能彻底移除），
  // 收起展开区，底部回到主色的「发送反馈」按钮，焦点交给它
  turnOffSite.addEventListener('click', async () => {
    if (!host) return;
    excluded = true;
    feedbackSection.classList.remove('open');
    render();
    await saveExcluded();
    if (tab?.id) await browser.tabs.reload(tab.id);
    feedbackToggle.focus();
  });

  // 页面没有浅色版本时如实提示：放在最后异步探测，不阻塞首次渲染和事件绑定
  if (host && isEnabled && !excluded) {
    stillDark = await isStillDark(tab?.id);
    render();
  }
};

main();
