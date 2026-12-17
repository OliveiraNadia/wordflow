interface Props {
  value: number;
  max: number;
  label: string;
  tone?: 'default' | 'inverted';
}

export function ProgressBar({ value, max, label, tone = 'default' }: Props) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-valuetext={`${pct}%`}
      className={`mt-2 h-2 w-full overflow-hidden rounded-full ${tone === 'inverted' ? 'bg-white/15' : 'bg-line'}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${tone === 'inverted' ? 'bg-marker' : 'bg-learned'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
