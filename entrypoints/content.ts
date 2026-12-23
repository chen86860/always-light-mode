import { addLightModeStyle, removeLightModeStyle, restoreMetaColorScheme } from './utils/styles/light-mode';
import { neutralizeDarkStyles, restoreDarkRules } from './utils/styles/dark-mode';
import { setupStyleObserver, teardownStyleObserver } from './utils/observers/style-observer';
import { setupThemeObserver, teardownThemeObserver } from './utils/observers/theme-observer';
import { setupShadowObserver, teardownShadowObserver } from './utils/observers/shadow-observer';
import { setupAppleMusicFix, teardownAppleMusicFix } from './utils/sites/apple-music';
import { setupCoindcxFix, teardownCoindcxFix } from './utils/sites/coindcx';
import { setupEveryFix, teardownEveryFix } from './utils/sites/every';
import { setupOpencodeFix, teardownOpencodeFix } from './utils/sites/opencode';
import { setupRevolutFix, teardownRevolutFix } from './utils/sites/revolut';
import { setupSpotifyFix, teardownSpotifyFix } from './utils/sites/spotify';
import { setupWechatFix, teardownWechatFix } from './utils/sites/wechat';
import { setupWebdockFix, teardownWebdockFix } from './utils/sites/webdock';
import {
  lightModeEnabledStorage,
  disabledSitesStorage,
  siteModeStorage,
  enabledSitesStorage,
  isSiteOn,
} from './utils/storage';
import { isInjectableDocument } from './utils/document-type';
import { isPageStillDark } from './utils/page-tone';

/** 通知 MAIN world 补丁启停，见 inject.content.ts */
export const STATE_EVENTS = { enable: '__almEnable', disable: '__almDisable' } as const;

/**
 * ISOLATED world 内容脚本，由 background 通过 scripting.registerContentScripts
 * 动态注册——脚本被注入即代表"当前站点应启用"，无需在加载路径上查询 storage。
 * 运行中的开关切换通过 storage watch 无刷新启停。
 */
export default defineContentScript({
  matches: ['<all_urls>'],
  registration: 'runtime',
  main() {
    // popup 用 ping 探测本页是否已注入脚本（未注入且需要启用时才刷新页面）。
    // 注册在最前面：即使本页不做任何改写，也要应答，避免 popup 白刷新一次。
    // alm-status：popup 询问改写后页面是否仍是深色（站点没有浅色版本时如实提示）
    let active = false;
    browser.runtime.onMessage.addListener(
      (message: unknown, _sender: unknown, sendResponse: (response: unknown) => void) => {
        if (message === 'alm-ping') sendResponse('alm-pong');
        if (message === 'alm-status') sendResponse({ stillDark: active && isPageStillDark() });
      },
    );

    // XML/SVG/RSS 等由浏览器内置的 XML 查看器渲染，文档树就是用户看到的内容，
    // 注入 <style>、改写属性都会直接污染显示（且这类文档不吃 color-scheme）
    if (!isInjectableDocument()) return;

    const enable = () => {
      if (active) return;
      active = true;
      document.dispatchEvent(new Event(STATE_EVENTS.enable));
      addLightModeStyle();
      setupThemeObserver();
      setupStyleObserver();
      setupShadowObserver();
      setupAppleMusicFix();
      setupOpencodeFix();
      setupWechatFix();
      setupWebdockFix();
      setupCoindcxFix();
      setupRevolutFix();
      setupSpotifyFix();
      setupEveryFix();
    };

    const disable = () => {
      if (!active) return;
      active = false;
      document.dispatchEvent(new Event(STATE_EVENTS.disable));
      teardownThemeObserver();
      teardownStyleObserver();
      teardownShadowObserver();
      teardownAppleMusicFix();
      teardownOpencodeFix();
      teardownWechatFix();
      teardownWebdockFix();
      teardownCoindcxFix();
      teardownRevolutFix();
      teardownSpotifyFix();
      teardownEveryFix();
      restoreDarkRules();
      restoreMetaColorScheme();
      removeLightModeStyle();
    };

    // 注入即启用
    enable();

    // 页面加载完成后全量兜底清扫一次（覆盖 adoptedStyleSheets 的后期赋值等观察不到的路径）
    window.addEventListener('load', () => {
      if (active) neutralizeDarkStyles();
    });

    // 无刷新响应开关变化
    const applyState = async () => {
      (await isSiteOn(location.hostname)) ? enable() : disable();
    };
    lightModeEnabledStorage.watch(applyState);
    disabledSitesStorage.watch(applyState);
    siteModeStorage.watch(applyState);
    enabledSitesStorage.watch(applyState);
  },
});
