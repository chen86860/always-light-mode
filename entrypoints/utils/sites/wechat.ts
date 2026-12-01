import { neutralizeDarkRules } from '../styles/dark-mode';

/**
 * 微信公众号文章（mp.weixin.qq.com）的暗色规则几乎都在 res.wx.qq.com 的跨域样式表里，
 * 这些 <link> 没带 crossorigin，cssRules 不可读，通用逻辑只能跳过。
 * 好在 CDN 返回了 Access-Control-Allow-Origin: *：给原 <link> 补上 crossorigin="anonymous"，
 * 浏览器会以 CORS 模式重新加载，之后就能改写其中的暗色规则；CDN 不支持 CORS 时加载失败，
 * 去掉 crossorigin 回到原状。
 *
 * 防闪烁：样式表加载完会先参与渲染、稍后才派发 load，等 load 再改写会漏出一帧暗色。
 * 所以每帧在 requestAnimationFrame 里轮询（rAF 回调在样式计算和绘制之前执行），
 * 样式表一变得可读就当帧改写。直接改原 <link> 而不是克隆一份，是因为这些是 Vite 产物，
 * 页面脚本会等原 <link> 的 load，不能禁用它。
 *
 * 重新请求的 <link> 不再阻塞首帧，首帧会缺样式（衬线字体、无排版）。所以页面解析阶段
 * 先把页面设为透明，等这些样式表全部改写完再显示，效果等同于浏览器原本的渲染阻塞；最多 3 秒。
 */
const HOSTNAME = 'mp.weixin.qq.com';
const CLOAK_ID = '__always-light-mode-wechat-cloak__';
const CLOAK_TIMEOUT = 3000;

const pending = new Set<HTMLLinkElement>();
let observer: MutationObserver | null = null;
let frame = 0;
let cloakTimer = 0;

const cloak = () => {
  if (document.getElementById(CLOAK_ID)) return;
  const style = document.createElement('style');
  style.id = CLOAK_ID;
  // 用 opacity 而不是 visibility：正文元素带内联 visibility: visible，会把 hidden 覆盖掉
  style.textContent = ':root { opacity: 0 !important; }';
  document.documentElement.appendChild(style);
  cloakTimer = window.setTimeout(uncloak, CLOAK_TIMEOUT);
};

const uncloak = () => {
  clearTimeout(cloakTimer);
  document.getElementById(CLOAK_ID)?.remove();
};

const isCrossOriginStylesheet = (link: HTMLLinkElement) => {
  if (!link.rel.includes('stylesheet') || link.crossOrigin !== null) return false;
  try {
    return new URL(link.href).origin !== location.origin;
  } catch {
    return false;
  }
};

/** 可读则改写并返回 true；仍在加载（sheet 为空）或不可读时返回 false */
const tryNeutralize = (link: HTMLLinkElement) => {
  try {
    if (!link.sheet || link.sheet.cssRules.length === 0) return false;
  } catch {
    return false;
  }
  neutralizeDarkRules(link.sheet);
  return true;
};

const poll = () => {
  for (const link of pending) {
    if (tryNeutralize(link)) pending.delete(link);
  }
  frame = pending.size > 0 ? requestAnimationFrame(poll) : 0;
  if (!frame) uncloak();
};

const patch = (link: HTMLLinkElement) => {
  if (!isCrossOriginStylesheet(link)) return;

  link.crossOrigin = 'anonymous';
  // 只改 crossorigin 不会触发重新加载；重设 href 对加载中的表也不一定生效（实测 weui.min.css），
  // 把 rel 临时切成无意义的值再切回来，才能稳定地以 CORS 模式重新请求
  link.rel = 'x';
  link.rel = 'stylesheet';
  pending.add(link);
  // 兜底：轮询漏掉的情况（如空样式表、后台标签页 rAF 暂停）在 load 时补上
  link.addEventListener('load', () => {
    if (pending.delete(link)) tryNeutralize(link);
    if (pending.size === 0) uncloak();
  }, { once: true });
  link.addEventListener('error', () => {
    if (!pending.delete(link) || !observer) return;
    link.removeAttribute('crossorigin');
    if (pending.size === 0) uncloak();
  }, { once: true });
  if (document.readyState === 'loading') cloak();
  if (!frame) frame = requestAnimationFrame(poll);
};

const scan = (root: ParentNode) => {
  root.querySelectorAll<HTMLLinkElement>('link[rel*="stylesheet"]').forEach(patch);
};

export const setupWechatFix = () => {
  if (location.hostname !== HOSTNAME || observer) return;

  // 文章页的组件样式会被脚本陆续插入，持续监听
  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof HTMLLinkElement) patch(node);
        else if (node instanceof Element) scan(node);
      });
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  scan(document);
};

/**
 * 断开监听、停止轮询。补上的 crossorigin 保留：去掉会让整张表再加载一次，
 * 而改写过的暗色规则已由 restoreDarkRules 还原，保留它对页面没有可见影响。
 */
export const teardownWechatFix = () => {
  if (!observer) return;
  observer.disconnect();
  observer = null;
  cancelAnimationFrame(frame);
  frame = 0;
  pending.clear();
  uncloak();
};
