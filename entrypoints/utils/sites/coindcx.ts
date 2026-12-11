import { backgroundAt, luminance } from '../page-tone';

/**
 * CoinDCX 交易页（coindcx.com/futures 等）默认 <html data-theme="dark">，通用逻辑改成 light 后
 * 会命中站点自带、但没做完整的 [data-theme="light"] 调色板：
 * - --base-secondary / --base-tertiary 只有深色值（60% / 30% 的白），浅色主题里没定义，
 *   回落到 :root 的白色，Available、Margin、Max Buy 等标签变成白底白字；
 * - Logo、星标、信息、加减号、复选框等图标是 <img src="*.svg">，图本身就画成白色，
 *   静态资源里也没有对应的深色版本可以替换。
 * 变量直接补上浅色值；图标在运行时取像素判断：浅色背景上、以白色为主的 SVG 做反色
 * （invert + hue-rotate 让白变黑，Logo 里的橙色基本保持原色相），实色按钮上的白图标不动。
 */
const STYLE_ID = '__always-light-mode-coindcx__';
const INVERT_ATTR = 'data-alm-invert';

const STYLE = `
  html[data-theme="light"] {
    --base-secondary: rgba(22, 22, 22, 0.6);
    --base-tertiary: rgba(22, 22, 22, 0.3);
  }
  img[${INVERT_ATTR}] { filter: invert(1) hue-rotate(180deg) !important; }
`;

const isCoindcx = () => location.hostname === 'coindcx.com' || location.hostname.endsWith('.coindcx.com');

let observer: MutationObserver | null = null;
let ctx: CanvasRenderingContext2D | null = null;
const whiteArtwork = new Map<string, boolean>();

/** 不透明像素里过半是白色，就算白色图标；跨域图片会污染 canvas，读不了就当不是 */
const isWhiteArtwork = (img: HTMLImageElement) => {
  const cached = whiteArtwork.get(img.currentSrc);
  if (cached !== undefined) return cached;
  let result = false;
  try {
    ctx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.canvas.width = ctx.canvas.height = 24;
      ctx.clearRect(0, 0, 24, 24);
      ctx.drawImage(img, 0, 0, 24, 24);
      const data = ctx.getImageData(0, 0, 24, 24).data;
      let opaque = 0;
      let white = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 64) continue;
        opaque++;
        if (data[i] > 230 && data[i + 1] > 230 && data[i + 2] > 230) white++;
      }
      result = opaque > 0 && white / opaque > 0.5;
    }
  } catch {
    result = false;
  }
  whiteArtwork.set(img.currentSrc, result);
  return result;
};

const check = (img: HTMLImageElement) => {
  if (!observer) return;
  if (!img.complete) {
    img.addEventListener('load', () => check(img), { once: true });
    return;
  }
  let isSvg = false;
  try {
    isSvg = new URL(img.currentSrc).pathname.toLowerCase().endsWith('.svg');
  } catch {
    // currentSrc 为空或无法解析
  }
  const bg = backgroundAt(img.parentElement);
  const onLightBg = !bg || luminance(bg) > 0.5;
  const invert = isSvg && img.naturalWidth > 0 && onLightBg && isWhiteArtwork(img);
  if (img.hasAttribute(INVERT_ATTR) !== invert) img.toggleAttribute(INVERT_ATTR, invert);
};

const scan = (root: ParentNode) => {
  if (root instanceof HTMLImageElement) check(root);
  else root.querySelectorAll('img').forEach(check);
};

let pendingLoad: (() => void) | null = null;

const start = () => {
  pendingLoad = null;
  observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes') check(m.target as HTMLImageElement);
      else m.addedNodes.forEach((node) => node instanceof Element && scan(node));
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src', 'srcset'],
  });
  scan(document);
};

export const setupCoindcxFix = () => {
  if (!isCoindcx() || document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = STYLE;
  document.documentElement.appendChild(style);

  // 背景色要等站点样式就绪才判断得准，页面加载完成后再开始扫描图标
  if (document.readyState === 'complete') {
    start();
  } else {
    pendingLoad = start;
    window.addEventListener('load', start, { once: true });
  }
};

export const teardownCoindcxFix = () => {
  if (pendingLoad) {
    window.removeEventListener('load', pendingLoad);
    pendingLoad = null;
  }
  observer?.disconnect();
  observer = null;
  document.querySelectorAll(`img[${INVERT_ATTR}]`).forEach((img) => img.removeAttribute(INVERT_ATTR));
  document.getElementById(STYLE_ID)?.remove();
};
