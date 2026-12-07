import { cn } from '@/lib/utils';

/** 缓慢旋转的太阳光芒，纯装饰；首页首屏与反馈页共用 */
export function SunBurst({ className }: { className?: string }) {
  return (
    <svg className={cn('sun-burst', className)} viewBox="0 0 400 400" aria-hidden="true">
      <g className="sun-rays">
        {Array.from({ length: 24 }, (_, index) => <rect key={index} x="197" y="8" width="6" height={index % 2 ? 44 : 72} rx="3" transform={`rotate(${index * 15} 200 200)`} />)}
      </g>
      <circle className="sun-core" cx="200" cy="200" r="96" />
    </svg>
  );
}
