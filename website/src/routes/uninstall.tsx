import { createFileRoute } from '@tanstack/react-router';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { ChromeMark } from '@/components/chrome-mark';
import { Button } from '@/components/ui/button';
import { resolveCopy } from '@/components/uninstall/copy';
import { FeedbackPage } from '@/components/uninstall/feedback-page';
import { getFeedbackConfig } from '@/lib/feedback-config';

export const Route = createFileRoute('/uninstall')({
  validateSearch: (search: Record<string, unknown>): { v?: string; lang?: string } => ({
    v: typeof search.v === 'string' ? search.v.slice(0, 64) : undefined,
    lang: typeof search.lang === 'string' ? search.lang.slice(0, 35) : undefined,
  }),
  loader: () => getFeedbackConfig(),
  head: () => ({ meta: [{ title: 'Always Light Mode — Uninstall feedback' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: UninstallPage,
});

const CHROME_STORE_URL = 'https://chromewebstore.google.com/detail/always-light-mode/njnammmpdodmfkodnfpammnpdcbhnlcm';

/** 插件卸载后由 runtime.setUninstallURL 打开：/uninstall?v=<版本>&lang=<UI 语言> */
function UninstallPage() {
  const { v, lang } = Route.useSearch();
  const { turnstileUninstallSiteKey } = Route.useLoaderData();
  const { locale, copy } = resolveCopy(lang);

  return (
    <FeedbackPage
      copy={copy}
      locale={locale}
      intro={{ eyebrow: copy.eyebrow, title: copy.title, body: copy.intro }}
      aside={
        <a href={CHROME_STORE_URL} target="_blank" rel="noopener noreferrer" className="text-link mt-10">
          <RotateCcw aria-hidden="true" />{copy.reinstall}
        </a>
      }
      actions={
        <>
          <Button size="lg" className="rounded-full bg-brand-strong px-5 text-white hover:bg-brand-strong/90 [&_svg]:size-4" nativeButton={false} render={<a href={CHROME_STORE_URL} target="_blank" rel="noopener noreferrer" />}>
            <ChromeMark data-icon="inline-start" />{copy.reinstall}
          </Button>
          <a href="/" className="text-link"><ArrowLeft aria-hidden="true" />{copy.back}</a>
        </>
      }
      form={{ version: v, source: 'uninstall', turnstileSiteKey: turnstileUninstallSiteKey }}
    />
  );
}
