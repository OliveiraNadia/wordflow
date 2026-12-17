export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex flex-col leading-none">
      <span
        className={`font-serif text-2xl font-semibold tracking-tight ${inverted ? 'text-white' : 'text-ink'}`}
      >
        Word<span className={inverted ? 'marker marker-under' : 'marker'}>Flow</span>
      </span>
      <span className={`mt-1 text-[0.72rem] ${inverted ? 'text-white/80' : 'text-muted'}`}>
        English Vocabulary Learning Platform
      </span>
    </span>
  );
}
