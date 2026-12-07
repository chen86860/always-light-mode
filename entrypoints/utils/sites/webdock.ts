/**
 * Webdock 控制台（app.webdock.io）只有暗色：官方已下线浅色主题，:root 里只剩一套深色
 * 语义变量（Tailwind v4 @theme），没有可切换的浅色版本，通用逻辑无从下手。
 * 好在颜色几乎都走变量，直接给出一套浅色值即可：
 * - 正文文字用的是 --color-white（body { color: var(--color-white) }），
 *   --color-neutral-* 是不同透明度的白，用作描边和弱化底色，都改成墨色；
 * - 实色底（主按钮、状态色、黑底角标）上的白字要保持白色：在这些元素上把
 *   --color-white 改回 #fff，子元素继承；
 * - 状态色原值是给深底调的亮色，在白底上对比度不足，换成同色相的深色；
 * - logo 原图是白色的 *-dark.svg，站点上还留着深色字的同名浅色版本，直接替换。
 */
const HOSTNAME = 'app.webdock.io';
const STYLE_ID = '__always-light-mode-webdock__';

const INK = '#11161c';

const STYLE = `
  :root {
    --color-white: ${INK} !important;
    --color-neutral: ${INK} !important;
    --color-neutral-100: ${INK} !important;
    --color-neutral-50: ${INK}80 !important;
    --color-neutral-40: ${INK}66 !important;
    --color-neutral-30: ${INK}4d !important;
    --color-neutral-25: ${INK}40 !important;
    --color-neutral-20: ${INK}33 !important;
    --color-neutral-15: ${INK}26 !important;
    --color-neutral-10: ${INK}1a !important;
    --color-neutral-5: ${INK}0d !important;
    --color-neutral-muted: ${INK}12 !important;
    --color-gray-950: #f6f7f9 !important;
    --color-gray-900: #eceff3 !important;
    --color-background: #f6f7f9 !important;
    --color-background-secondary: #eceff3 !important;
    --color-background-hover: ${INK}0d !important;
    --color-foreground: ${INK} !important;
    --color-foreground-muted: ${INK}26 !important;
    --color-foreground-secondary: ${INK}d9 !important;
    --color-card: #ffffff !important;
    --color-success-100: #15803d !important;
    --color-success: #15803d !important;
    --color-primary: #15803d !important;
    --color-warning-100: #b45309 !important;
    --color-warning: #b45309 !important;
    --color-info-100: #0369a1 !important;
    --color-info: #0369a1 !important;
    --color-danger-100: #dc2626 !important;
    --color-danger: #dc2626 !important;
    --color-primary-link: #0b8a4e !important;
  }
  :root :is(.bg-primary, .bg-primary-button, .bg-success, .bg-danger, .bg-info, .bg-warning,
    .bg-black, .bg-black\\/60, .bg-black\\/80,
    [data-selected][class*="data-selected:bg-success"]) {
    --color-white: #fff;
  }
  img[src$="/legacy/logo-icon-dark.svg"] { content: url(/app/images/legacy/logo-icon.svg); }
  img[src$="/legacy/logo-text-dark.svg"] { content: url(/app/images/legacy/logo-text.svg); }
`;

export const setupWebdockFix = () => {
  if (location.hostname !== HOSTNAME || document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = STYLE;
  // 挂在 <html> 下：document_start 时 <head> 可能尚未解析，且不受 Nuxt 更新 <head> 影响
  document.documentElement.appendChild(style);
};

export const teardownWebdockFix = () => {
  document.getElementById(STYLE_ID)?.remove();
};
