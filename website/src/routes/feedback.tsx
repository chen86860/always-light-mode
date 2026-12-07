import { createFileRoute } from '@tanstack/react-router';
import { ArrowLeft, Mail } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { resolveCopy } from '@/components/uninstall/copy';
import UninstallForm from '@/components/uninstall/uninstall-form';
import { getFeedbackConfig } from '@/lib/feedback-config';
import type { Reason } from '@/lib/feedback';

// 插件还在用，"不再需要"不适用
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
  component: FeedbackPage,
});

/** 插件 popup 打开：/feedback?v=<版本>&lang=<UI 语言>&reason=<broke|noEffect>&site=<当前网址> */
function FeedbackPage() {
  const { v, lang, reason, site } = Route.useSearch();
  const { turnstileSiteKey } = Route.useLoaderData();
  const { locale, copy } = resolveCopy(lang);

  return (
    <div lang={locale} className="min-h-dvh">
      <header className="shell feedback-header">
        <BrandMark />
        <a href="/" className="text-link"><ArrowLeft className="size-4" aria-hidden="true" />{copy.back}</a>
      </header>

      <main id="main-content" tabIndex={-1} className="shell feedback-layout">
        <div className="feedback-intro">
          <p className="eyebrow"><span className="brand-dot" />{copy.pageEyebrow}</p>
          <h1>{copy.pageTitle}</h1>
          <p>{copy.pageIntro}</p>
          <div className="mt-8 flex items-start gap-3"><Mail className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><p className="text-base text-muted-foreground">{copy.emailNote}</p></div>
        </div>
        <UninstallForm
          // 用户还在用插件：问题标题换掉"为什么卸载"；从 popup 来的不需要再提示 popup 入口
          copy={{ ...copy, reasonLabel: copy.pageReasonLabel, hints: { noEffect: copy.hints.noEffect } }}
          locale={locale}
          version={v}
          source="popup"
          turnstileSiteKey={turnstileSiteKey}
          reasons={REASONS}
          initialReason={reason}
          initialSite={site}
        />
      </main>
    </div>
  );
}
