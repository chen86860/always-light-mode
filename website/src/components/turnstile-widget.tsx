import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
  getResponse: (widgetId: string) => string | undefined;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<TurnstileApi> | null = null;

/** 全站只加载一次官方脚本；加载失败后清空缓存，允许下次重试 */
const loadTurnstile = () => {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('turnstile failed to load'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

export interface TurnstileHandle {
  /** 运行一次校验并返回新 token；需要人机交互时组件才会显示，等用户完成后再返回 */
  execute: () => Promise<string>;
}

/**
 * 隐式 Turnstile：execution=execute 让校验只在提交时运行，appearance=interaction-only
 * 让大多数访客完全看不到组件；只有被判为可疑、需要点一下时才出现（onInteractive 通知外层给出提示）。
 * 服务端仍会校验每个 token，所以隐藏组件不降低防护。
 */
export function TurnstileWidget({
  siteKey,
  language,
  onInteractive,
  ref,
}: {
  siteKey: string;
  language: string;
  onInteractive: (needed: boolean) => void;
  ref: Ref<TurnstileHandle>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const pending = useRef<{ resolve: (token: string) => void; reject: (error: Error) => void } | null>(null);
  const onInteractiveRef = useRef(onInteractive);
  useEffect(() => {
    onInteractiveRef.current = onInteractive;
  });

  // 同步外部脚本与 DOM（不是派生状态）：页面加载时预先渲染好隐藏的组件，提交时才执行
  useEffect(() => {
    let cancelled = false;
    const settle = (error?: Error, token?: string) => {
      const waiter = pending.current;
      pending.current = null;
      onInteractiveRef.current(false);
      if (error) waiter?.reject(error);
      else if (token) waiter?.resolve(token);
    };
    loadTurnstile()
      .then((api) => {
        if (cancelled || !container.current) return;
        const id = api.render(container.current, {
          sitekey: siteKey,
          language,
          theme: 'light',
          size: 'flexible',
          execution: 'execute',
          appearance: 'interaction-only',
          callback: (token: string) => settle(undefined, token),
          'error-callback': () => settle(new Error('turnstile error')),
          'timeout-callback': () => settle(new Error('turnstile timeout')),
          'before-interactive-callback': () => onInteractiveRef.current(true),
          'after-interactive-callback': () => onInteractiveRef.current(false),
        });
        widget.current = { api, id };
      })
      .catch(() => settle(new Error('turnstile failed to load')));
    return () => {
      cancelled = true;
      if (widget.current) widget.current.api.remove(widget.current.id);
      widget.current = null;
    };
  }, [siteKey, language]);

  useImperativeHandle(ref, () => ({
    execute: () =>
      new Promise<string>((resolve, reject) => {
        const current = widget.current;
        if (!current) {
          reject(new Error('turnstile not ready'));
          return;
        }
        pending.current = { resolve, reject };
        // token 只能用一次：上次提交留下的 token 先清掉，再跑新的校验
        if (current.api.getResponse(current.id)) current.api.reset(current.id);
        current.api.execute(current.id);
      }),
  }));

  return <div ref={container} />;
}
