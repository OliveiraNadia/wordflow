import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { config } from '../services/config';
import { ApiError } from '../services/http';
import { fetchWords } from '../services/wordService';
import type { DataSource, Word } from '../types/word';
import { mergeWords } from '../utils/normalize';
import { useToast } from './ToastContext';

export type LoadStatus = 'idle' | 'loading' | 'success' | 'error';

export const STORAGE_KEYS = {
  words: 'wordflow:words',
  favorites: 'wordflow:favorites',
  learned: 'wordflow:learned',
  source: 'wordflow:source',
  lastFetch: 'wordflow:last-fetch',
} as const;

const AUTO_REFRESH_AFTER_MS = 30 * 60 * 1000;
const SLOW_AFTER_MS = 6000;

interface VocabularyContextValue {
  words: Word[];
  status: LoadStatus;
  error: string | null;
  warning: string | null;
  isSlow: boolean;
  lastAdded: number;
  source: DataSource;
  setSource: (source: DataSource) => void;
  loadMore: () => Promise<void>;
  favorites: string[];
  learned: string[];
  isFavorite: (id: string) => boolean;
  isLearned: (id: string) => boolean;
  toggleFavorite: (word: Word) => void;
  toggleLearned: (word: Word) => void;
}

const VocabularyContext = createContext<VocabularyContextValue | null>(null);

const defaultSource: DataSource = config.apiUrl ? 'api' : 'bff';

export function VocabularyProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const [words, setWords] = useLocalStorage<Word[]>(STORAGE_KEYS.words, []);
  const [favorites, setFavorites] = useLocalStorage<string[]>(STORAGE_KEYS.favorites, []);
  const [learned, setLearned] = useLocalStorage<string[]>(STORAGE_KEYS.learned, []);
  const [source, setSourceState] = useLocalStorage<DataSource>(STORAGE_KEYS.source, defaultSource);
  const [lastFetch, setLastFetch] = useLocalStorage<number>(STORAGE_KEYS.lastFetch, 0);

  const [status, setStatus] = useState<LoadStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const [lastAdded, setLastAdded] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const wordsRef = useRef(words);
  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  const load = useCallback(
    async (from: DataSource, { silent = false } = {}) => {
      controller.current?.abort();
      const ctrl = new AbortController();
      controller.current = ctrl;
      setStatus('loading');
      setError(null);
      setIsSlow(false);
      const slowTimer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);

      try {
        const result = await fetchWords(from, ctrl.signal);
        const known = new Set(wordsRef.current.map((w) => w.id));
        const added = result.words.filter((w) => !known.has(w.id)).length;
        setWords((current) => mergeWords(current, result.words));
        setLastAdded(added);
        setWarning(
          result.degraded ? (result.warning ?? 'Resposta obtida por contingência.') : null,
        );
        setLastFetch(Date.now());
        setStatus('success');
        if (!silent) {
          notify(
            added > 0
              ? `${added} ${added === 1 ? 'palavra nova adicionada' : 'palavras novas adicionadas'}`
              : 'Nenhuma palavra nova desta vez',
            added > 0 ? 'success' : 'info',
          );
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Erro inesperado ao carregar palavras.');
        setStatus('error');
      } finally {
        clearTimeout(slowTimer);
        setIsSlow(false);
      }
    },
    [notify, setLastFetch, setWords],
  );

  // Primeira visita (ou acervo antigo): busca automaticamente.
  useEffect(() => {
    if (words.length === 0 || Date.now() - lastFetch > AUTO_REFRESH_AFTER_MS) {
      // Busca de dados ao montar: sincronização com sistema externo (API).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void load(source, { silent: true });
    }
    return () => controller.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMore = useCallback(() => load(source), [load, source]);

  const setSource = useCallback(
    (next: DataSource) => {
      setSourceState(next);
      void load(next);
    },
    [load, setSourceState],
  );

  const favSet = useMemo(() => new Set(favorites), [favorites]);
  const learnedSet = useMemo(() => new Set(learned), [learned]);

  const toggleFavorite = useCallback(
    (word: Word) => {
      const on = !favSet.has(word.id);
      setFavorites((list) => (on ? [...list, word.id] : list.filter((id) => id !== word.id)));
      notify(
        on ? `“${word.word}” destacada nos favoritos` : `“${word.word}” removida dos favoritos`,
        on ? 'success' : 'info',
      );
    },
    [favSet, notify, setFavorites],
  );

  const toggleLearned = useCallback(
    (word: Word) => {
      const on = !learnedSet.has(word.id);
      setLearned((list) => (on ? [...list, word.id] : list.filter((id) => id !== word.id)));
      notify(
        on ? `“${word.word}” marcada como aprendida` : `“${word.word}” voltou para a revisão`,
        on ? 'success' : 'info',
      );
    },
    [learnedSet, notify, setLearned],
  );

  const value = useMemo<VocabularyContextValue>(
    () => ({
      words,
      status,
      error,
      warning,
      isSlow,
      lastAdded,
      source,
      setSource,
      loadMore,
      favorites,
      learned,
      isFavorite: (id) => favSet.has(id),
      isLearned: (id) => learnedSet.has(id),
      toggleFavorite,
      toggleLearned,
    }),
    [
      words,
      status,
      error,
      warning,
      isSlow,
      lastAdded,
      source,
      setSource,
      loadMore,
      favorites,
      learned,
      favSet,
      learnedSet,
      toggleFavorite,
      toggleLearned,
    ],
  );

  return <VocabularyContext.Provider value={value}>{children}</VocabularyContext.Provider>;
}

export function useVocabulary() {
  const ctx = useContext(VocabularyContext);
  if (!ctx) throw new Error('useVocabulary deve ser usado dentro de <VocabularyProvider>');
  return ctx;
}
