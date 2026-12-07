import { useState, type SubmitEvent } from 'react';
import { Check, LoaderCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet, FieldLegend } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { TurnstileWidget } from '@/components/turnstile-widget';
import { SUPPORT_EMAIL } from '@/lib/feedback-email';
import { LIMITS, REASONS, type FeedbackSource, type Reason } from '@/lib/feedback';
import type { UninstallCopy } from './copy';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = 'idle' | 'sending' | 'sent' | 'error';

/** 卸载页与 /feedback 页共用：提交到 /api/feedback，Turnstile 防刷，邮箱选填以便回复 */
export default function UninstallForm({
  copy,
  locale,
  version,
  source,
  turnstileSiteKey,
  reasons = REASONS,
  initialReason,
  initialSite = '',
}: {
  copy: UninstallCopy;
  locale: string;
  version?: string;
  source: FeedbackSource;
  turnstileSiteKey: string;
  reasons?: readonly Reason[];
  initialReason?: Reason;
  initialSite?: string;
}) {
  const [reason, setReason] = useState<Reason | null>(initialReason ?? null);
  const [site, setSite] = useState(initialSite);
  const [details, setDetails] = useState('');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  const [attempted, setAttempted] = useState(false);

  const reasonInvalid = attempted && !reason;
  const emailInvalid = attempted && email.trim() !== '' && !EMAIL_RE.test(email.trim());
  const captchaMissing = attempted && !token;
  const hint = reason ? copy.hints[reason] : undefined;

  const send = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    const form = event.currentTarget;
    if (!reason) {
      form.querySelector<HTMLElement>('[role="radio"]')?.focus();
      return;
    }
    if (email.trim() && !EMAIL_RE.test(email.trim())) {
      form.querySelector<HTMLElement>('#email')?.focus();
      return;
    }
    if (!token) return;

    setStatus('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ source, reason, site, details, email, version, lang: locale, token }),
      });
      setStatus(res.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
    // token 只能用一次：无论成败都换一个新的挑战，失败后可直接重试
    setCaptchaKey((key) => key + 1);
  };

  if (status === 'sent') {
    return (
      <div className="feedback-form">
        <p role="status" className="feedback-status"><Check className="mb-2 size-5" aria-hidden="true" />{copy.sent}</p>
      </div>
    );
  }

  return (
    <form className="feedback-form" onSubmit={send} noValidate aria-labelledby="reason-label">
      <FieldGroup className="gap-8">
        <FieldSet className="gap-4" data-invalid={reasonInvalid || undefined}>
          <FieldLegend id="reason-label" className="mb-0 text-base font-semibold">{copy.reasonLabel}</FieldLegend>
          <RadioGroup value={reason ?? ''} onValueChange={(value) => setReason(value as Reason)} className="gap-3" aria-labelledby="reason-label" aria-invalid={reasonInvalid || undefined} aria-describedby={reasonInvalid ? 'reason-error' : undefined}>
            {reasons.map((key) => (
              <Label key={key} htmlFor={`reason-${key}`} className="feedback-reason">
                <RadioGroupItem id={`reason-${key}`} value={key} />{copy.reasons[key]}
              </Label>
            ))}
          </RadioGroup>
          {reasonInvalid && <p id="reason-error" role="alert" className="feedback-error">{copy.reasonError}</p>}
          {hint && <p className="feedback-hint">{hint}</p>}
        </FieldSet>

        <Field className="gap-3">
          <FieldLabel className="text-base font-medium" htmlFor="site">{copy.siteLabel}</FieldLabel>
          <Input id="site" name="site" inputMode="url" autoComplete="url" maxLength={LIMITS.site} value={site} onChange={(e) => setSite(e.target.value)} placeholder={copy.sitePlaceholder} className="feedback-input bg-background px-4 py-3 text-base md:text-base" />
        </Field>

        <Field className="gap-3">
          <FieldLabel className="text-base font-medium" htmlFor="details">{copy.detailsLabel}</FieldLabel>
          <Textarea id="details" name="details" rows={4} maxLength={LIMITS.details} value={details} onChange={(e) => setDetails(e.target.value)} className="feedback-input min-h-32 resize-y bg-background px-4 py-3 text-base md:text-base" aria-describedby="details-count" />
          <p id="details-count" className="text-right text-xs text-muted-foreground tabular-nums">{details.length} / {LIMITS.details}</p>
        </Field>

        <Field className="gap-3" data-invalid={emailInvalid || undefined}>
          <FieldLabel className="text-base font-medium" htmlFor="email">{copy.emailLabel}</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="email" maxLength={LIMITS.email} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-invalid={emailInvalid || undefined} aria-describedby="email-hint" className="feedback-input bg-background px-4 py-3 text-base md:text-base" />
          <FieldDescription id="email-hint">{emailInvalid ? <span role="alert" className="feedback-error">{copy.emailError}</span> : copy.emailHint}</FieldDescription>
        </Field>

        <div className="flex flex-col items-start gap-4">
          <div className="w-full">
            <TurnstileWidget siteKey={turnstileSiteKey} language={locale} resetKey={captchaKey} onToken={setToken} />
            {captchaMissing && <p role="alert" className="feedback-error mt-2">{copy.captchaError}</p>}
          </div>
          <Button type="submit" size="lg" disabled={status === 'sending'} className="w-full whitespace-normal sm:w-auto">
            {status === 'sending' ? <LoaderCircle data-icon="inline-start" className="animate-spin" aria-hidden="true" /> : <Send data-icon="inline-start" aria-hidden="true" />}
            {status === 'sending' ? copy.sending : copy.submit}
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
