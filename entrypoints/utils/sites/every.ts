/**
 * Every（every.to）除普通文章、About 等少数页面外都只有深色：首页、列表、搜索、登录和
 * 特稿的颜色直接写死在 Tailwind 类上（bg-black、text-white、bg-[#151515]），没有主题可切换。
 * 所以对深色页面做整页反色，再把照片、视频和本来就是浅色的区块反回来；
 * 自带浅色的页面不匹配 DARK_PAGE，保持原样。用 :has() 判断，站内跳转时自动跟随。
 */
const STYLE_ID = '__always-light-mode-every__';

const INVERT = 'invert(1) hue-rotate(180deg)';

// 特稿（data-post-theme）、指南正文（.every-guide）、其余深色页面（#app-shell 带 bg-black）
const DARK_PAGE = ':root:has(.post[data-post-theme="dark"], .every-guide, #app-shell.bg-black)';

// 站点自己的浅色区块：品牌蓝区块和按钮、隐私设置弹窗、注册墙
const LIGHT_BLOCK =
  ':is(.bg-everyblue, [class~="bg-[#c0f0fb]"], [data-privacy-modal], [aria-labelledby="ai-level-regwall-title"])';

// SVG 和 onboarding/icons/every-*.png 是白色的 logo 和图标，跟着反色才看得见；特稿头图上压着标题，也跟着反色，只反回作者头像；
// 顶部横幅的关闭按钮压在横幅图片上，和图片一起反回来
const MEDIA =
  ':is(img:not([src*=".svg"], [src*="/onboarding/icons/every-"], [data-vc-hero] *), [data-vc-hero] img[src*="/avatar/"], video:not([data-vc-hero] *), iframe, img[src$="/google-g.svg"], button[aria-label="Close banner"])';

const STYLE = `
  ${DARK_PAGE} { filter: ${INVERT} !important; }
  /* 滚动条等原生控件先按深色画，反色后才是浅色；多写一个 :root 压过通用样式的 !important */
  ${DARK_PAGE}, ${DARK_PAGE} * { color-scheme: dark !important; }
  ${DARK_PAGE} :is(${LIGHT_BLOCK}, ${MEDIA}) { filter: ${INVERT} !important; }
  ${DARK_PAGE} ${LIGHT_BLOCK}, ${DARK_PAGE} ${LIGHT_BLOCK} * { color-scheme: light !important; }
  /* 已经整体反回来的区块里不再重复反色 */
  ${DARK_PAGE} ${LIGHT_BLOCK} :is(${LIGHT_BLOCK}, ${MEDIA}) { filter: none !important; }
  /* 顶层元素（全屏、模态框）不受根元素滤镜影响，里面的图片也不能反色 */
  ${DARK_PAGE} :is(:fullscreen, :modal, :popover-open),
  ${DARK_PAGE} :is(:fullscreen, :modal, :popover-open) :is(${LIGHT_BLOCK}, ${MEDIA}) { filter: none !important; }
`;

export const setupEveryFix = () => {
  if (location.hostname !== 'every.to' || document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = STYLE;
  // 挂在 <html> 下：document_start 时 <head> 可能尚未解析
  document.documentElement.appendChild(style);
};

export const teardownEveryFix = () => {
  document.getElementById(STYLE_ID)?.remove();
};
