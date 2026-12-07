import { createFileRoute } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resolveCopy } from '@/components/uninstall/copy';
import { FeedbackPage } from '@/components/uninstall/feedback-page';
import { getFeedbackConfig } from '@/lib/feedback-config';
import type { Reason } from '@/lib/feedback';

// 用户还在用插件，"不再需要"不适用
const REASONS: Reason[] = ['broke', 'noEffect', 'other'];

interface Search {
  v?: string;
  lang?: string;
  reason?: Reason;
  site?: string;
}

export const Route = createFileRoute('/feedback')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    v: typeof search.v === 'string' ? search.v.slice(0, 64) : undefined,
    lang: typeof search.lang === 'string' ? search.lang.slice(0, 35) : undefined,
    reason: REASONS.find((r) => r === search.reason),
    site: typeof search.site === 'string' ? search.site.slice(0, 2048) : undefined,
  }),
  loader: () => getFeedbackConfig(),
  head: () => ({ meta: [{ title: 'Always Light Mode — Report a problem' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: FeedbackRoute,
});

/**
 * 插件 popup 打开：/feedback?v=<版本>&lang=<UI 语言>&reason=<broke|noEffect>&site=<当前网址>；
 * 官网首页的反馈入口直接打开 /feedback（无版本号，来源记为 website）
 */
function FeedbackRoute() {
  const { v, lang, reason, site } = Route.useSearch();
  const { turnstileSiteKey } = Route.useLoaderData();
  const { locale, copy } = resolveCopy(lang);

  return (
    <FeedbackPage
      // 用户还在用插件：问题标题换掉"为什么卸载"；不显示原因提示——
      // popup 已经说明过"没有浅色版本"并带上了网址，提示只会把发送按钮挤出首屏
      copy={{ ...copy, reasonLabel: copy.pageReasonLabel, hints: {} }}
      locale={locale}
      intro={{ eyebrow: copy.pageEyebrow, title: copy.pageTitle, body: copy.pageIntro }}
      actions={
        <Button size="lg" className="rounded-full px-5" nativeButton={false} render={<a href="/" />}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />{copy.back}
        </Button>
      }
      form={{
        version: v,
        source: v ? 'popup' : 'website',
        turnstileSiteKey,
        reasons: REASONS,
        initialReason: reason,
        initialSite: site,
      }}
    />
  );
}
