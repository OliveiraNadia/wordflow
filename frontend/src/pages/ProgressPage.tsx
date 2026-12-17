import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Feedback';
import { ProgressBar } from '../components/ProgressBar';
import { WordGrid } from '../components/WordCard';
import { useVocabulary } from '../contexts/VocabularyContext';

export function ProgressPage() {
  const { words, isLearned } = useVocabulary();
  const learned = words.filter((w) => isLearned(w.id));
  const toReview = words.length - learned.length;
  const pct = words.length ? Math.round((learned.length / words.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Progresso
        </h1>
        <p className="mt-2 text-muted">Acompanhe as palavras que você já domina.</p>
      </header>

      <section
        aria-label="Resumo do progresso"
        className="rounded-2xl border border-line bg-surface p-6"
      >
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-serif text-5xl font-semibold text-learned tabular-nums">
            {pct}%
          </span>
          <span className="text-muted">
            {learned.length} aprendidas, {toReview} para revisar
          </span>
        </p>
        <ProgressBar value={learned.length} max={words.length} label="Palavras aprendidas" />
      </section>

      {learned.length === 0 ? (
        <EmptyState
          title="Nenhuma palavra aprendida ainda"
          action={
            <Link
              to="/vocabulario?filtro=revisar"
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft"
            >
              Revisar palavras
            </Link>
          }
        >
          Quando souber usar uma palavra sem consultar, marque-a como aprendida.
        </EmptyState>
      ) : (
        <WordGrid words={learned} />
      )}
    </div>
  );
}
