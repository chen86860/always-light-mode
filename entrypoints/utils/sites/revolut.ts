/**
 * Revolut 网页版（app.revolut.com）的主题来自 cookie revo_theme_mode（用户在 App 里选的深色/浅色），
 * 有这个 cookie 时完全不看 prefers-color-scheme。<html data-theme="dark"> 由通用逻辑改写，
 * 但 React 应用还会在内部再套几层 data-theme="dark"：包住整个应用的 <span>、弹窗层等，
 * 配色变量按最近的 data-theme 生效，只改 <html> 页面依旧是深色。
 * 这里监听整棵 DOM，把嵌套的 data-theme="dark" 改成站点自带的 light 主题，关闭时逐一还原。
 */
const ATTR = 'data-theme';

const isRevolut = () => location.hostname === 'revolut.com' || location.hostname.endsWith('.revolut.com');

let observer: MutationObserver | null = null;
/** 被改写成 light 的元素，teardown 时还原为 dark */
const edits = new Set<Element>();

const rewrite = (el: Element) => {
  if (el.getAttribute(ATTR) !== 'dark') return;
  el.setAttribute(ATTR, 'light');
  edits.add(el);
};

const scan = (root: Element) => {
  rewrite(root);
  root.querySelectorAll(`[${ATTR}="dark"]`).forEach(rewrite);
};

export const setupRevolutFix = () => {
  if (!isRevolut() || observer) return;

  observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes') rewrite(m.target as Element);
      else m.addedNodes.forEach((node) => node instanceof Element && scan(node));
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [ATTR],
  });
  scan(document.documentElement);
};

export const teardownRevolutFix = () => {
  observer?.disconnect();
  observer = null;
  // 只还原仍是我们改写后状态的元素，避免覆盖页面后续的变更
  for (const el of edits) {
    if (el.getAttribute(ATTR) === 'light') el.setAttribute(ATTR, 'dark');
  }
  edits.clear();
};
