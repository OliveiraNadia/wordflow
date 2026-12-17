import { BookOpen, Check, Highlighter, Volume2 } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ConnectionNotices, EmptyState, ErrorState, FetchButton } from '../components/Feedback';
import { ProgressBar } from '../components/ProgressBar';
import { speak } from '../components/WordCard';
import { useVocabulary } from '../contexts/VocabularyContext';
import { pickWordOfDay } from '../utils/normalize';

export function DashboardPage() {
  const {
    words,
    favorites,
    learned,
    status,
    error,
    loadMore,
    isFavorite,
    isLearned,
    toggleFavorite,
    toggleLearned,
  } = useVocabulary();
  const wordOfDay = useMemo(() => pickWordOfDay(words), [words]);
  const learnedCount = words.filter((w) => learned.includes(w.id)).length;
  const favoriteCount = words.filter((w) => favorites.includes(w.id)).length;
  const recent = words.slice(0, 5);

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Seu vocabulário em inglês
        </h1>
        <p className="mt-3 text-[1.05rem] leading-relaxed text-muted">
          Cada busca traz cinco palavras novas geradas por IA, com significado e um exemplo de uso.
          Favorite as que quer revisar e marque as que já domina.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Palavra do dia */}
        <section
          aria-labelledby="wod-title"
          className="relative min-h-[21rem] overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-10"
        >
          <h2 id="wod-title" className="text-sm font-medium text-white/80">
            Palavra do dia
          </h2>
          {wordOfDay ? (
            <>
              <p
                className="mt-4 font-serif text-5xl leading-none font-semibold break-words sm:text-6xl"
                lang="en"
              >
                <span className="marker marker-under">{wordOfDay.word}</span>
              </p>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/95">
                {wordOfDay.description}
              </p>
              <blockquote
                lang="en"
                className="mt-4 max-w-xl border-l-[3px] border-marker pl-4 font-serif text-lg text-white/85 italic"
              >
                {wordOfDay.useCase}
              </blockquote>
              <div className="mt-8 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => speak(wordOfDay.word)}
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium hover:bg-white/20"
                >
                  <Volume2 aria-hidden size={16} /> Ouvir
                </button>
                <button
                  type="button"
                  aria-pressed={isFavorite(wordOfDay.id)}
                  onClick={() => toggleFavorite(wordOfDay)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
                    isFavorite(wordOfDay.id)
                      ? 'bg-marker text-ink'
                      : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  <Highlighter aria-hidden size={16} />{' '}
                  {isFavorite(wordOfDay.id) ? 'Nos favoritos' : 'Favoritar'}
                </button>
                <button
                  type="button"
                  aria-pressed={isLearned(wordOfDay.id)}
                  onClick={() => toggleLearned(wordOfDay)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
                    isLearned(wordOfDay.id)
                      ? 'bg-learned-soft text-learned'
                      : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  <Check aria-hidden size={16} />{' '}
                  {isLearned(wordOfDay.id) ? 'Aprendida' : 'Marcar como aprendida'}
                </button>
              </div>
            </>
          ) : status === 'loading' ? (
            <div aria-hidden className="mt-5 animate-pulse space-y-4">
              <div className="h-14 w-2/3 rounded-lg bg-white/15" />
              <div className="h-4 w-full rounded bg-white/10" />
              <div className="h-4 w-4/5 rounded bg-white/10" />
            </div>
          ) : (
            <p className="mt-4 text-white/85">
              A palavra do dia aparece assim que você buscar as primeiras palavras.
            </p>
          )}
        </section>

        {/* Resumo */}
        <section
          aria-labelledby="summary-title"
          className="flex flex-col rounded-3xl border border-line bg-surface p-7"
        >
          <h2 id="summary-title" className="font-serif text-xl font-semibold text-ink">
            Seu progresso
          </h2>
          <dl className="mt-5 divide-y divide-line">
            <div className="flex items-baseline justify-between py-3">
              <dt className="text-muted">Palavras disponíveis</dt>
              <dd
                className="font-serif text-3xl font-semibold text-ink tabular-nums"
                data-testid="stat-total"
              >
                {words.length}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-3">
              <dt className="text-muted">Favoritas</dt>
              <dd
                className="font-serif text-3xl font-semibold text-ink tabular-nums"
                data-testid="stat-favorites"
              >
                {favoriteCount}
              </dd>
            </div>
            <div className="flex items-baseline justify-between pt-3">
              <dt className="text-muted">Aprendidas</dt>
              <dd
                className="font-serif text-3xl font-semibold text-learned tabular-nums"
                data-testid="stat-learned"
              >
                {learnedCount}
              </dd>
            </div>
          </dl>
          <ProgressBar value={learnedCount} max={words.length} label="Palavras aprendidas" />
          <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row lg:flex-col 2xl:flex-row">
            <Link
              to="/vocabulario"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-marker px-5 whitespace-nowrap py-2.5 text-sm font-semibold text-ink hover:bg-marker/85"
            >
              <BookOpen aria-hidden size={16} /> Abrir vocabulário
            </Link>
            <FetchButton variant="secondary" />
          </div>
        </section>
      </div>

      {/* Avisos abaixo do destaque para não deslocar o layout (CLS) quando a resposta chega. */}
      {status === 'error' && error && words.length === 0 && (
        <ErrorState message={error} onRetry={() => void loadMore()} />
      )}
      <ConnectionNotices />

      <section aria-labelledby="recent-title">
        <div className="flex items-baseline justify-between">
          <h2 id="recent-title" className="font-serif text-xl font-semibold text-ink">
            Adicionadas recentemente
          </h2>
          {recent.length > 0 && (
            <Link
              to="/vocabulario"
              className="text-sm font-medium text-ink-soft underline underline-offset-4 hover:text-ink"
            >
              Ver todas
            </Link>
          )}
        </div>
        {recent.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Nenhuma palavra ainda" action={<FetchButton />}>
              Busque o primeiro lote para começar a montar seu vocabulário.
            </EmptyState>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
            {recent.map((w) => (
              <li key={w.id}>
                <Link
                  to={`/vocabulario?busca=${encodeURIComponent(w.word)}`}
                  className="flex flex-col gap-0.5 px-5 py-3.5 hover:bg-paper sm:flex-row sm:items-baseline sm:gap-4"
                >
                  <span
                    lang="en"
                    className="font-serif text-lg font-semibold text-ink sm:w-44 sm:shrink-0"
                  >
                    {w.word}
                  </span>
                  <span className="text-sm text-muted">{w.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
