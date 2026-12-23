/**
 * 判断页面改写后是否仍是深色：用来发现"只有深色、没有浅色版本"的网站，
 * 让 popup 如实告诉用户插件在这里不起作用，而不是显示"已应用"。
 *
 * 只看背景：在视口里取几个采样点，从命中的元素往上找第一个不透明的背景色；
 * 多数采样点落在深色背景上才算深色，避免被深色头图、代码块之类的局部区域误判。
 */
const SAMPLES: [number, number][] = [
  [0.5, 0.5],
  [0.25, 0.3],
  [0.75, 0.3],
  [0.25, 0.75],
  [0.75, 0.75],
];

let ctx: CanvasRenderingContext2D | null = null;

/** 借 canvas 把任意 CSS 颜色（oklch、color-mix 等）解析成 RGBA */
const toRgba = (color: string): [number, number, number, number] | null => {
  ctx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
};

export const luminance = ([r, g, b]: [number, number, number, number]) => {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

export const backgroundAt = (el: Element | null) => {
  for (let node = el; node; node = node.parentElement) {
    const { backgroundColor } = getComputedStyle(node);
    if (backgroundColor === 'transparent' || backgroundColor === 'rgba(0, 0, 0, 0)') continue;
    const rgba = toRgba(backgroundColor);
    if (rgba && rgba[3] > 0.5) return rgba;
  }
  // 一路透明到根：画布底色由 color-scheme 决定，插件已强制为浅色
  return null;
};

export const isPageStillDark = () => {
  const { innerWidth: w, innerHeight: h } = window;
  if (!w || !h) return false;
  // 整页反色的站点（见 sites/spotify.ts）：计算样式里的背景色是反色前的值，按反色后的判断
  const inverted = getComputedStyle(document.documentElement).filter.includes('invert(1)');
  let dark = 0;
  for (const [x, y] of SAMPLES) {
    const bg = backgroundAt(document.elementFromPoint(x * w, y * h));
    if (!bg) continue;
    const [r, g, b, a] = bg;
    if (luminance(inverted ? [255 - r, 255 - g, 255 - b, a] : bg) < 0.2) dark++;
  }
  return dark > SAMPLES.length / 2;
};
