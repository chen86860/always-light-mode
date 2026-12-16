import { createServerFn } from '@tanstack/react-start';
import { env } from 'cloudflare:workers';

/** Turnstile site key 是公开值，放在 wrangler vars 里由服务端下发，换 key 不用改代码 */
export const getFeedbackConfig = createServerFn({ method: 'GET' }).handler(() => ({
  turnstileSiteKey: env.TURNSTILE_SITE_KEY as string,
  turnstileUninstallSiteKey: env.TURNSTILE_UNINSTALL_SITE_KEY as string,
}));
