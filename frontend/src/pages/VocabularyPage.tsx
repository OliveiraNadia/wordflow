import { Search, X } from 'lucide-react';
import { useId, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConnectionNotices, EmptyState, ErrorState, FetchButton } from '../components/Feedback';
import { SkeletonGrid, WordGrid } from '../components/WordCard';
import { useVocabulary } from '../contexts/VocabularyContext';
import { useDebounce } from '../hooks/useDebounce';
import { config } from '../services/config';
import type { DataSource } from '../types/word';
import { matchesSearch } from '../utils/normalize';

type Filter = 'todas' | 'revisar' | 'favoritas' | 'aprendidas';
const filters: { value: Filter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'revisar', label: 'Para revisar' },
  { value: 'favoritas', label: 'Favoritas' },
  { value: 'aprendidas', label: 'Aprendidas' },
];

export function VocabularyPage() {
  const { words, status, error, loadMore, isFavorite, isLearned, source, setSource } =
    useVocabulary();
  const [params, setParams] = useSearchParams();
  const query = params.get('busca') ?? '';
  const filter = (params.get('filtro') as Filter) || 'todas';
  const debounced = useDebounce(query, 150);
  const searchId = useId();
  const sourceId = useId();

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && !(key === 'filtro' && value === 'todas')) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const visible = useMemo(
    () =>
      words.filter((w) => {
        if (filter === 'favoritas' && !isFavorite(w.id)) return false;
        if (filter === 'aprendidas' && !isLearned(w.id)) return false;
        if (filter === 'revisar' && isLearned(w.id)) return false;
        return matchesSearch(w, debounced);
      }),
    [words, filter, debounced, isFavorite, isLearned],
  );

  const firstLoad = status === 'loading' && words.length === 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Vocabulário
          </h1>
          <p className="mt-2 text-muted">
            {words.length} {words.length === 1 ? 'palavra carregada' : 'palavras carregadas'}. Cada
            busca adiciona um novo lote.
          </p>
        </div>
        <FetchButton />
      </header>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <label htmlFor={searchId} className="sr-only">
            Pesquisar palavras
          </label>
          <Search
            aria-hidden
            size={18}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => update('busca', e.target.value.slice(0, 50))}
            placeholder="Pesquisar por palavra, significado ou exemplo"
            className="w-full rounded-full border border-line bg-paper py-2.5 pr-10 pl-10 text-[0.95rem] placeholder:text-muted focus:border-ink-soft focus:bg-surface focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => update('busca', '')}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1.5 text-muted hover:text-ink"
              aria-label="Limpar pesquisa"
            >
              <X aria-hidden size={16} />
            </button>
          )}
        </div>

        <fieldset className="flex flex-wrap gap-1.5">
          <legend className="sr-only">Filtrar palavras</legend>
          {filters.map((f) => (
            <label
              key={f.value}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink-soft ${
                filter === f.value ? 'bg-ink text-white' : 'bg-paper text-ink-soft hover:bg-line'
              }`}
            >
              <input
                type="radio"
                name="filtro"
                value={f.value}
                checked={filter === f.value}
                onChange={() => update('filtro', f.value)}
                className="sr-only"
              />
              {f.label}
            </label>
          ))}
        </fieldset>

        <div className="flex items-center gap-2">
          <label htmlFor={sourceId} className="text-sm whitespace-nowrap text-muted">
            Fonte
          </label>
          <select
            id={sourceId}
            value={source}
            onChange={(e) => setSource(e.target.value as DataSource)}
            className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm text-ink focus:border-ink-soft focus:outline-none"
          >
            <option value="api" disabled={!config.apiUrl}>
              WordFlow API
            </option>
            <option value="bff">BFF da aula</option>
          </select>
        </div>
      </div>

      <ConnectionNotices />
      {status === 'error' && error && (
        <ErrorState message={error} onRetry={() => void loadMore()} />
      )}

      <p aria-live="polite" className="sr-only">
        {status !== 'loading' && `${visible.length} palavras exibidas`}
      </p>

      {firstLoad ? (
        <SkeletonGrid />
      ) : visible.length > 0 ? (
        <>
          {status === 'loading' && <SkeletonGrid count={3} />}
          <WordGrid words={visible} />
        </>
      ) : words.length === 0 ? (
        status !== 'error' && (
          <EmptyState title="Seu vocabulário está vazio" action={<FetchButton />}>
            Busque o primeiro lote de palavras para começar.
          </EmptyState>
        )
      ) : (
        <EmptyState
          title={debounced ? `Nada encontrado para “${debounced}”` : 'Nenhuma palavra neste filtro'}
          action={
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className="rounded-full border border-ink/20 px-5 py-2 text-sm font-semibold text-ink hover:border-ink"
            >
              Limpar pesquisa e filtros
            </button>
          }
        >
          A pesquisa considera apenas as palavras já carregadas. Busque novas palavras para ampliar
          o acervo.
        </EmptyState>
      )}
    </div>
  );
}
