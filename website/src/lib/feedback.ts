export const REASONS = ['broke', 'noEffect', 'notNeeded', 'other'] as const;
export type Reason = (typeof REASONS)[number];

/** uninstall：卸载页；popup：插件面板打开的 /feedback；website：从官网首页进入的 /feedback */
export const FEEDBACK_SOURCES = ['uninstall', 'popup', 'website'] as const;
export type FeedbackSource = (typeof FEEDBACK_SOURCES)[number];

export const LIMITS = { site: 2048, details: 2000, email: 254 } as const;

export interface Feedback {
  source: FeedbackSource;
  reason: Reason;
  site: string;
  details: string;
  email: string;
  version: string;
  lang: string;
}

export type ParseResult = { ok: true; data: Feedback; token: string } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const str = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const oneOf = <T extends string>(list: readonly T[], value: unknown): T | undefined =>
  list.find((item) => item === value);

/** 校验表单提交的 JSON：原因必选，其余可选；版本和语言只保留安全字符，避免进邮件主题时被拼接注入 */
export function parseFeedback(body: unknown): ParseResult {
  if (!body || typeof body !== 'object') return { ok: false, error: 'invalid_body' };
  const input = body as Record<string, unknown>;

  const reason = oneOf(REASONS, input.reason);
  if (!reason) return { ok: false, error: 'invalid_reason' };
  const source = oneOf(FEEDBACK_SOURCES, input.source) ?? 'uninstall';

  const email = str(input.email, LIMITS.email);
  if (email && !EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email' };

  const token = str(input.token, 4096);
  if (!token) return { ok: false, error: 'missing_token' };

  return {
    ok: true,
    token,
    data: {
      source,
      reason,
      email,
      site: str(input.site, LIMITS.site),
      details: str(input.details, LIMITS.details),
      version: str(input.version, 32).replace(/[^\w.-]/g, ''),
      lang: str(input.lang, 35).replace(/[^\w-]/g, ''),
    },
  };
}

/** 从网址里取出主机名放进主题，方便在收件箱里一眼看出是哪个站点；不是网址就截断原文 */
const siteLabel = (site: string) => {
  if (!site) return '';
  try {
    return new URL(/^[a-z][\w+.-]*:\/\//i.test(site) ? site : `https://${site}`).hostname;
  } catch {
    return site.replace(/[\r\n]+/g, ' ').slice(0, 80);
  }
};

export function formatFeedbackEmail(data: Feedback) {
  const kind = data.source === 'uninstall' ? 'Uninstall feedback' : 'Feedback';
  const host = siteLabel(data.site);
  const subject = [
    `[Always Light Mode${data.version ? ` v${data.version}` : ''}] ${kind} - ${data.reason}`,
    host,
  ]
    .filter(Boolean)
    .join(' - ');
  const text = [
    `Reason: ${data.reason}`,
    data.site && `Site: ${data.site}`,
    data.details && `\n${data.details}\n`,
    `Reply to: ${data.email || '(not provided)'}`,
    `Version: ${data.version || 'unknown'} · Language: ${data.lang || 'unknown'} · Source: ${data.source}`,
  ]
    .filter(Boolean)
    .join('\n');
  return { subject, text };
}
