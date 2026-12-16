import { createFileRoute } from '@tanstack/react-router';
import { env } from 'cloudflare:workers';
import { formatFeedbackEmail, parseFeedback, type FeedbackSource } from '@/lib/feedback';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const FROM = { email: 'feedback@emmmm.dev', name: 'Always Light Mode' };

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status });

/**
 * Turnstile 服务端校验：token 只能用一次，有效期 5 分钟。
 * 卸载页用的是单独的 widget，按 source 选对应的 secret；token 和 secret 不属于同一个 widget 时校验直接失败
 */
async function verifyTurnstile(token: string, ip: string | null, source: FeedbackSource) {
  const form = new FormData();
  form.append('secret', source === 'uninstall' ? env.TURNSTILE_UNINSTALL_SECRET_KEY : env.TURNSTILE_SECRET_KEY);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch(SITEVERIFY_URL, { method: 'POST', body: form });
  const outcome = (await res.json()) as { success: boolean; 'error-codes'?: string[] };
  return outcome;
}

/**
 * 卸载页与插件 popup 共用的反馈接口：Turnstile 防刷，通过 Email Service 发到维护者邮箱；
 * 用户留了邮箱就设为 Reply-To，直接回复即可联系到用户。不落库、不记录 IP。
 */
export const Route = createFileRoute('/api/feedback')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json(400, { ok: false, error: 'invalid_body' });
        }

        const parsed = parseFeedback(body);
        if (!parsed.ok) return json(400, { ok: false, error: parsed.error });

        const captcha = await verifyTurnstile(parsed.token, request.headers.get('CF-Connecting-IP'), parsed.data.source);
        if (!captcha.success) {
          console.warn('turnstile rejected', captcha['error-codes']);
          return json(403, { ok: false, error: 'captcha_failed' });
        }

        const { subject, text } = formatFeedbackEmail(parsed.data);
        try {
          await env.EMAIL.send({
            from: FROM,
            to: env.FEEDBACK_TO,
            ...(parsed.data.email ? { replyTo: parsed.data.email } : {}),
            subject,
            text,
          });
        } catch (error) {
          const code = error instanceof Error && 'code' in error ? error.code : undefined;
          console.error('feedback email failed', code, error instanceof Error ? error.message : error);
          return json(502, { ok: false, error: 'send_failed' });
        }
        return json(200, { ok: true });
      },
    },
  },
});
