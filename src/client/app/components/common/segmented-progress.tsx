import { cn } from 'cn';

/** Bar made of blocks (N of `total` filled), not continuous — an explicit decision over the smooth `<Progress>`. */
export function SegmentedProgress({
  total,
  filled,
  className,
}: {
  total: number;
  filled: number;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="flex flex-1 gap-1">
        {Array.from({ length: total }).map((_, index) => (
          <div
            key={index}
            className={cn(
              'h-2 w-6 shrink-0 rounded-full',
              index < filled ? 'bg-primary' : 'bg-slate-200',
            )}
          />
        ))}
      </div>
      <span className="shrink-0 text-xs font-semibold text-slate-600">
        {filled}/{total}
      </span>
    </div>
  );
}
