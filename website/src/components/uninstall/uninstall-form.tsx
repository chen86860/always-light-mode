import { useRef, useState, type SubmitEvent } from 'react';
import { LoaderCircle, Send, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet, FieldLegend } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { TurnstileWidget, type TurnstileHandle } from '@/components/turnstile-widget';
import { SUPPORT_EMAIL } from '@/lib/feedback-email';
import { LIMITS, REASONS, type FeedbackSource, type Reason } from '@/lib/feedback';
import type { UninstallCopy } from './copy';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = 'idle' | 'verifying' | 'sending' | 'error';

/** 发送成功后交给页面展示的回执 */
export interface SentFeedback {
  reason: Reason;
  site: string;
  email: string;
}

/**
 * 卸载页与 /feedback 页共用：提交到 /api/feedback。
 * Turnstile 是隐式的：点发送时才校验，只有被判可疑时才出现需要点一下的组件。
 */
export default function UninstallForm({
  copy,
  locale,
  version,
  source,
  turnstileSiteKey,
  reasons = REASONS,
  initialReason,
  initialSite = '',
  onSent,
}: {
  copy: UninstallCopy;
  locale: string;
  version?: string;
  source: FeedbackSource;
  turnstileSiteKey: string;
  reasons?: readonly Reason[];
  initialReason?: Reason;
  initialSite?: string;
  onSent: (sent: SentFeedback) => void;
}) {
  const [reason, setReason] = useState<Reason | null>(initialReason ?? null);
  const [site, setSite] = useState(initialSite);
  const [details, setDetails] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [needsCheck, setNeedsCheck] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const turnstile = useRef<TurnstileHandle>(null);

  const trimmedEmail = email.trim();
  const reasonInvalid = attempted && !reason;
  const emailInvalid = attempted && trimmedEmail !== '' && !EMAIL_RE.test(trimmedEmail);
  const busy = status === 'verifying' || status === 'sending';
  const hint = reason ? copy.hints[reason] : undefined;

  const send = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    const form = event.currentTarget;
    if (!reason) {
      form.querySelector<HTMLElement>('[role="radio"]')?.focus();
      return;
    }
    if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
      form.querySelector<HTMLElement>('#email')?.focus();
      return;
    }

    try {
      setStatus('verifying');
      const token = await turnstile.current!.execute();
      setStatus('sending');
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ source, reason, site, details, email: trimmedEmail, version, lang: locale, token }),
      });
      if (!res.ok) throw new Error(`feedback ${res.status}`);
      onSent({ reason, site: site.trim(), email: trimmedEmail });
    } catch {
      setStatus('error');
    }
  };

  return (
    <form className="feedback-form" onSubmit={send} noValidate aria-labelledby="reason-label" aria-busy={busy || undefined}>
      <FieldGroup className="gap-6">
        <FieldSet className="gap-3" data-invalid={reasonInvalid || undefined}>
          <FieldLegend id="reason-label" className="mb-3 text-base font-semibold">{copy.reasonLabel}</FieldLegend>
          <RadioGroup value={reason ?? ''} onValueChange={(value) => setReason(value as Reason)} className="feedback-reasons" aria-labelledby="reason-label" aria-invalid={reasonInvalid || undefined} aria-describedby={reasonInvalid ? 'reason-error' : undefined}>
            {reasons.map((key) => (
              <Label key={key} htmlFor={`reason-${key}`} className="feedback-reason">
                <RadioGroupItem id={`reason-${key}`} value={key} />{copy.reasons[key]}
              </Label>
            ))}
          </RadioGroup>
          {reasonInvalid && <p id="reason-error" role="alert" className="feedback-error">{copy.reasonError}</p>}
          {hint && <p className="feedback-hint">{hint}</p>}
        </FieldSet>

        <Field className="gap-2.5">
          <FieldLabel className="text-base font-medium" htmlFor="site">{copy.siteLabel}</FieldLabel>
          <Input id="site" name="site" inputMode="url" autoComplete="url" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="next" maxLength={LIMITS.site} value={site} onChange={(e) => setSite(e.target.value)} placeholder={copy.sitePlaceholder} className="feedback-input bg-background px-4 py-3 text-base placeholder:text-foreground/60 md:text-base" />
        </Field>

        <Field className="gap-2.5">
          <div className="flex items-baseline justify-between gap-4">
            <FieldLabel className="text-base font-medium" htmlFor="details">{copy.detailsLabel}</FieldLabel>
            <span id="details-count" className="text-xs text-muted-foreground tabular-nums">{details.length} / {LIMITS.details}</span>
          </div>
          <Textarea id="details" name="details" rows={3} maxLength={LIMITS.details} value={details} onChange={(e) => setDetails(e.target.value)} className="feedback-input min-h-24 resize-y bg-background px-4 py-3 text-base md:text-base" aria-describedby="details-count" />
        </Field>

        <Field className="gap-2.5" data-invalid={emailInvalid || undefined}>
          <FieldLabel className="text-base font-medium" htmlFor="email">{copy.emailLabel}</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="email" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send" maxLength={LIMITS.email} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-invalid={emailInvalid || undefined} aria-describedby="email-hint" className="feedback-input bg-background px-4 py-3 text-base placeholder:text-foreground/60 md:text-base" />
          <FieldDescription id="email-hint">{emailInvalid ? <span role="alert" className="feedback-error">{copy.emailError}</span> : copy.emailHint}</FieldDescription>
        </Field>

        <div className="flex flex-col items-start gap-3">
          {/* 平时不占位；只有需要人机交互时 Turnstile 才在这里出现 */}
          <div className="feedback-check" data-visible={needsCheck || undefined}>
            {needsCheck && <p role="status" className="feedback-check-hint"><ShieldCheck className="size-4 shrink-0" aria-hidden="true" />{copy.captchaError}</p>}
            <TurnstileWidget ref={turnstile} siteKey={turnstileSiteKey} language={locale} onInteractive={setNeedsCheck} />
          </div>
          <Button type="submit" size="lg" disabled={busy} className="w-full whitespace-normal sm:w-auto">
            {busy ? <LoaderCircle data-icon="inline-start" className="animate-spin" aria-hidden="true" /> : <Send data-icon="inline-start" aria-hidden="true" />}
            {busy ? copy.sending : copy.submit}
          </Button>
          {status === 'error' && (
            <p role="alert" className="feedback-status">{copy.sendError} <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-4">{SUPPORT_EMAIL}</a></p>
          )}
          <p className="feedback-note">{copy.emailHelp} <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-4">{SUPPORT_EMAIL}</a></p>
        </div>
      </FieldGroup>
    </form>
  );
}
