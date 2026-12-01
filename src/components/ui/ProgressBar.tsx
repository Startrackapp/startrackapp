interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
}

export function ProgressBar({ value, max, label }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <div className="flex justify-between text-xs text-bg-light/80">
          <span>{label}</span>
          <span>
            {value}/{max} ({pct}%)
          </span>
        </div>
      )}
      <div className="h-2.5 w-full rounded-[999px] bg-bg-light/15 overflow-hidden">
        <div
          className="h-full rounded-[999px] bg-action-main transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}