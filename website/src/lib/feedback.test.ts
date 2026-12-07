import { describe, expect, it } from 'vitest';
import { formatFeedbackEmail, parseFeedback } from './feedback';

const base = { reason: 'noEffect', token: 'tok' };

describe('反馈表单校验', () => {
  it('只填原因即可通过，其余字段为空', () => {
    const result = parseFeedback(base);
    expect(result).toMatchObject({
      ok: true,
      token: 'tok',
      data: { source: 'uninstall', reason: 'noEffect', site: '', details: '', email: '' },
    });
  });

  it.each([
    [null, 'invalid_body'],
    [{ ...base, reason: 'hack' }, 'invalid_reason'],
    [{ ...base, email: 'not-an-email' }, 'invalid_email'],
    [{ reason: 'broke' }, 'missing_token'],
  ])('拒绝非法输入 %#', (body, error) => {
    expect(parseFeedback(body)).toEqual({ ok: false, error });
  });

  it('截断超长内容，清洗版本号与语言里的特殊字符', () => {
    const result = parseFeedback({
      ...base,
      details: 'x'.repeat(5000),
      version: '1.8.0\r\nBcc: evil@x.com',
      lang: 'en-US<script>',
      source: 'popup',
    });
    if (!result.ok) throw new Error(result.error);
    expect(result.data.details).toHaveLength(2000);
    expect(result.data.version).toBe('1.8.0Bccevilx.com');
    expect(result.data.lang).toBe('en-USscript');
    expect(result.data.source).toBe('popup');
  });
});

describe('反馈邮件内容', () => {
  it('主题带版本、来源、原因与站点主机名，正文含回复地址', () => {
    const result = parseFeedback({
      ...base,
      source: 'popup',
      site: 'https://app.webdock.io/app/dashboard?x=1',
      details: '控制台还是深色',
      email: 'user@example.com',
      version: '1.8.0',
      lang: 'zh-CN',
    });
    if (!result.ok) throw new Error(result.error);
    const { subject, text } = formatFeedbackEmail(result.data);
    expect(subject).toBe('[Always Light Mode v1.8.0] Feedback - noEffect - app.webdock.io');
    expect(text).toContain('Site: https://app.webdock.io/app/dashboard?x=1');
    expect(text).toContain('控制台还是深色');
    expect(text).toContain('Reply to: user@example.com');
  });

  it('站点只填主机名、没填邮箱时也能生成', () => {
    const result = parseFeedback({ ...base, reason: 'broke', site: 'example.com' });
    if (!result.ok) throw new Error(result.error);
    const { subject, text } = formatFeedbackEmail(result.data);
    expect(subject).toBe('[Always Light Mode] Uninstall feedback - broke - example.com');
    expect(text).toContain('Reply to: (not provided)');
  });

  it('官网首页进入的反馈标为 Feedback，来源记为 website', () => {
    const result = parseFeedback({ ...base, reason: 'other', source: 'website' });
    if (!result.ok) throw new Error(result.error);
    const { subject, text } = formatFeedbackEmail(result.data);
    expect(subject).toBe('[Always Light Mode] Feedback - other');
    expect(text).toContain('Source: website');
  });
});
