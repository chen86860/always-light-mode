/**
 * 把非关键工作推到 load 之后的空闲期执行。
 *
 * 分析脚本、埋点这类东西挂在 hydration 的关键路径上时，会和 entry chunk 抢带宽：
 * 实测移动端 Slow 4G 下 gtag.js 从 603ms 一直占用到 3956ms，而表单要等到
 * 4.6s 才可用。推到 load 之后，关键路径上就只剩渲染这个页面真正需要的代码。
 */
export function runWhenIdle(task: () => void) {
  if (typeof window === 'undefined') return;

  const schedule = () => {
    // Safari 到 16.4 才支持 requestIdleCallback，老版本退回 setTimeout
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => task(), { timeout: 3000 });
    } else {
      window.setTimeout(task, 1000);
    }
  };

  if (document.readyState === 'complete') {
    schedule();
  } else {
    window.addEventListener('load', schedule, { once: true });
  }
}
