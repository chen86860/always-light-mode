import { useEffect } from 'react';
import { runWhenIdle } from './when-idle';

// 与 tools 共用同一个 PostHog 项目，靠 product 属性区分站点
const POSTHOG_PROJECT_TOKEN = 'phc_9biiBNdgbqZlxcJdISohgz7VWJnC83jCexzXhrMKnd';

function initPostHog() {
  // 加载或初始化失败（被拦截等）一律吞掉，不影响页面功能
  import('posthog-js')
    .then(({ default: posthog }) => {
      posthog.init(POSTHOG_PROJECT_TOKEN, {
        api_host: 'https://a.emmmm.dev',
        defaults: '2026-08-30',
        disable_surveys: true,
        loaded: (posthog) => {
          posthog.register({
            product: 'always-light-mode',
            environment: import.meta.env.MODE,
          });
        },
      });
    })
    .catch(() => {});
}

export function PostHogAnalytics() {
  useEffect(() => {
    // posthog-js 不参与首屏：等 load 之后的空闲期再拉
    runWhenIdle(initPostHog);
  }, []);

  return null;
}
