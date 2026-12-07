import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Mail } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';
import { SunBurst } from '@/components/sun-burst';
import UninstallForm, { type SentFeedback } from './uninstall-form';
import type { UninstallCopy } from './copy';

const EASE = [0.22, 1, 0.36, 1] as const;

type FormProps = Omit<ComponentProps<typeof UninstallForm>, 'copy' | 'locale' | 'onSent'>;

/**
 * 卸载页与 /feedback 页的公共骨架：暖色顶带 + 太阳，左侧说明、右侧表单；
 * 发送成功后整页切换为致谢回执，并把焦点移到标题上，读屏能读到结果。
 */
export function FeedbackPage({
  copy,
  locale,
  intro,
  aside,
  actions,
  form,
}: {
  copy: UninstallCopy;
  locale: string;
  intro: { eyebrow: string; title: string; body: string };
  /** 表单页左栏底部的附加内容（如卸载页的重新安装链接） */
  aside?: ReactNode;
  /** 成功页的主要操作 */
  actions: ReactNode;
  form: FormProps;
}) {
  const [sent, setSent] = useState<SentFeedback | null>(null);

  return (
    <div lang={locale} className="feedback-page" data-sent={sent ? true : undefined}>
      <SunBurst className="feedback-sun" />
      <header className="shell feedback-header">
        <BrandMark />
        <a href="/" className="text-link"><ArrowLeft aria-hidden="true" />{copy.back}</a>
      </header>

      <main id="main-content" tabIndex={-1} className="shell">
        {sent ? (
          <FeedbackSuccess copy={copy} sent={sent} actions={actions} />
        ) : (
          <div className="feedback-layout">
            <div className="feedback-intro">
              <p className="eyebrow"><span className="brand-dot" />{intro.eyebrow}</p>
              <h1>{intro.title}</h1>
              <p>{intro.body}</p>
              <p className="feedback-intro-note"><Mail aria-hidden="true" />{copy.emailNote}</p>
              {aside}
            </div>
            <UninstallForm copy={copy} locale={locale} onSent={setSent} {...form} />
          </div>
        )}
      </main>
    </div>
  );
}

function FeedbackSuccess({ copy, sent, actions }: { copy: UninstallCopy; sent: SentFeedback; actions: ReactNode }) {
  const reduced = useReducedMotion();
  const title = useRef<HTMLHeadingElement>(null);
  // 整页切换后焦点会落回 body：移到标题上，键盘与读屏用户能直接得知发送成功
  useEffect(() => title.current?.focus(), []);

  const rise = (delay: number) => ({
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, ease: EASE, delay },
  });

  const rows = [
    { label: copy.receiptReason, value: copy.reasons[sent.reason] },
    sent.site && { label: copy.receiptSite, value: sent.site },
    sent.email && { label: copy.receiptReply, value: sent.email },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <section className="feedback-success" aria-labelledby="success-title">
      <motion.p className="eyebrow" {...rise(0.1)}>
        <span className="brand-dot" />{copy.successEyebrow}
      </motion.p>
      <motion.h1 {...rise(0.2)}>
        <span ref={title} id="success-title" tabIndex={-1} className="hero-highlight outline-none">{copy.successTitle}</span>
      </motion.h1>
      <motion.p className="feedback-success-body" {...rise(0.32)}>
        {sent.email ? copy.successReply.replace('{email}', sent.email) : copy.successBody}
      </motion.p>

      <motion.dl className="feedback-receipt" {...rise(0.44)}>
        {rows.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </motion.dl>

      <motion.div className="feedback-success-actions" {...rise(0.56)}>{actions}</motion.div>
    </section>
  );
}
