/**
 * Spotify（*.spotify.com）的配色变量全部定义在 .encore-dark-theme / .encore-light-theme 类下，
 * 通用逻辑只删掉 encore-dark-theme 会让变量全部失效：按钮底色、输入框边框消失，页面看不清。
 * 所以整个 spotify.com 都不删这个类（见 theme-observer.ts），再按页面区分：
 * - 登录页（accounts.spotify.com/…/login）自带完整的浅色主题，换成 encore-light-theme；
 * - 播放器（open.spotify.com）有大量写死的颜色，换类只能得到半成品，改用整页反色：
 *   反色后再把图片、视频等反回来，不依赖混淆过的类名；
 * - 其余页面（注册、重置密码等）没有浅色主题，保持站点原本的深色。
 */
const DARK_CLASS = 'encore-dark-theme';
const LIGHT_CLASS = 'encore-light-theme';
const STYLE_ID = '__always-light-mode-spotify__';

// /login、/en/login、/en/login/phone、/en/v2/login/phone、/zh-TW/login
const LOGIN_PATH = /^\/([a-z]{2}(-[a-z0-9]+)?\/)?(v\d+\/)?login(\/|$)/i;

// Apple 图标的 path 写死了白色填充，在白底上看不见
const LOGIN_STYLE = `
  .${LIGHT_CLASS} a[href*="/login/apple"] svg path { fill: currentColor; }
`;

const INVERT = 'invert(1) hue-rotate(180deg)';
const PLAYER = `:root.${DARK_CLASS}`;

const PLAYER_STYLE = `
  ${PLAYER} { filter: ${INVERT} !important; }
  /* 滚动条等原生控件先按深色画，反色后才是浅色；多写一个 :root 压过通用样式的 !important */
  ${PLAYER}, ${PLAYER} * { color-scheme: dark !important; }
  /* 图片、视频和绿色播放按钮反回原色 */
  ${PLAYER} :is(img, video, iframe, [style*="background-image"], [data-testid="play-button"], [id="onetrust-banner-sdk"]) {
    filter: ${INVERT} !important;
  }
  /* 歌手页头图上压着歌手名（反色后是黑字），把照片淡化到浅色底上才看得清 */
  ${PLAYER} [data-testid="background-image"] { filter: ${INVERT} opacity(0.45) !important; }
  /* 已经整体反回来的容器里不再重复反色 */
  ${PLAYER} :is([style*="background-image"], [data-testid="play-button"], [id="onetrust-banner-sdk"]) :is(img, video, iframe, [style*="background-image"], [data-testid="play-button"]) {
    filter: none !important;
  }
  /* 顶层元素（全屏、模态框）不受根元素滤镜影响，里面的图片也不能反色 */
  ${PLAYER} :is(:fullscreen, :modal, :popover-open),
  ${PLAYER} :is(:fullscreen, :modal, :popover-open) :is(img, video, iframe, [style*="background-image"], [data-testid="play-button"]) {
    filter: none !important;
  }
`;

const isSpotify = () => location.hostname === 'spotify.com' || location.hostname.endsWith('.spotify.com');

/** 通用逻辑不能删除的主题类 */
export const isSpotifyThemeClass = (cls: string) => cls === DARK_CLASS && isSpotify();

let observer: MutationObserver | null = null;
let swapped = false;

const swap = () => {
  if (document.documentElement.classList.replace(DARK_CLASS, LIGHT_CLASS)) swapped = true;
};

const addStyle = (css: string) => {
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = css;
  document.documentElement.appendChild(style);
};

export const setupSpotifyFix = () => {
  if (document.getElementById(STYLE_ID)) return;

  // 嵌在其他网站里的播放器（iframe）按封面配色，不处理
  if (location.hostname === 'open.spotify.com' && window === window.top) {
    addStyle(PLAYER_STYLE);
    return;
  }
  if (location.hostname !== 'accounts.spotify.com' || !LOGIN_PATH.test(location.pathname)) return;

  addStyle(LOGIN_STYLE);
  observer = new MutationObserver(swap);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  swap();
};

export const teardownSpotifyFix = () => {
  observer?.disconnect();
  observer = null;
  if (swapped) document.documentElement.classList.replace(LIGHT_CLASS, DARK_CLASS);
  swapped = false;
  document.getElementById(STYLE_ID)?.remove();
};
