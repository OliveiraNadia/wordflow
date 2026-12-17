import { Check, Highlighter, Volume2 } from 'lucide-react';
import { useVocabulary } from '../contexts/VocabularyContext';
import type { Word } from '../types/word';

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text: string) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

const originLabel: Record<Word['source'], string | null> = {
  bff: null,
  openai: 'Gerada pela contingência OpenAI',
  seed: 'Conjunto local de contingência',
};

export function WordCard({ word }: { word: Word }) {
  const { isFavorite, isLearned, toggleFavorite, toggleLearned } = useVocabulary();
  const fav = isFavorite(word.id);
  const learned = isLearned(word.id);
  const headingId = `word-${word.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className={`flex h-full flex-col rounded-2xl border bg-surface p-5 sm:p-6 ${
        learned ? 'border-learned/40' : 'border-line'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3
          id={headingId}
          className="font-serif text-[1.65rem] leading-tight font-semibold text-ink"
        >
          <span className={fav ? 'marker marker-animate' : ''}>{word.word}</span>
        </h3>
        {canSpeak() && (
          <button
            type="button"
            onClick={() => speak(word.word)}
            className="-mr-1 shrink-0 rounded-full p-2 text-muted hover:bg-paper hover:text-ink"
            aria-label={`Ouvir a pronúncia de ${word.word}`}
          >
            <Volume2 aria-hidden size={18} />
          </button>
        )}
      </div>

      {learned && (
        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-learned">
          <Check aria-hidden size={14} /> Aprendida
        </p>
      )}

      <p className="mt-3 text-[0.98rem] leading-relaxed text-text">{word.description}</p>

      <blockquote
        lang="en"
        className="mt-4 border-l-[3px] border-marker pl-3 font-serif text-[0.98rem] leading-relaxed text-ink-soft italic"
      >
        {word.useCase}
      </blockquote>

      {originLabel[word.source] && (
        <p className="mt-3 text-xs text-muted">{originLabel[word.source]}</p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button
          type="button"
          aria-pressed={fav}
          onClick={() => toggleFavorite(word)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
            fav
              ? 'border-marker bg-marker-soft text-ink'
              : 'border-line text-ink-soft hover:border-ink-soft'
          }`}
        >
          <Highlighter aria-hidden size={15} />
          {fav ? 'Nos favoritos' : 'Favoritar'}
        </button>
        <button
          type="button"
          aria-pressed={learned}
          onClick={() => toggleLearned(word)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
            learned
              ? 'border-learned bg-learned-soft text-learned'
              : 'border-line text-ink-soft hover:border-ink-soft'
          }`}
        >
          <Check aria-hidden size={15} />
          {learned ? 'Aprendida' : 'Marcar como aprendida'}
        </button>
      </div>
    </article>
  );
}

export function WordCardSkeleton() {
  return (
    <div aria-hidden className="h-full animate-pulse rounded-2xl border border-line bg-surface p-6">
      <div className="h-7 w-1/2 rounded bg-line" />
      <div className="mt-4 h-3.5 w-full rounded bg-line/80" />
      <div className="mt-2 h-3.5 w-4/5 rounded bg-line/80" />
      <div className="mt-5 h-3.5 w-11/12 rounded bg-line/60" />
      <div className="mt-6 flex gap-2">
        <div className="h-8 w-24 rounded-full bg-line/70" />
        <div className="h-8 w-40 rounded-full bg-line/70" />
      </div>
    </div>
  );
}

export function WordGrid({ words }: { words: Word[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {words.map((w) => (
        <li key={w.id}>
          <WordCard word={w} />
        </li>
      ))}
    </ul>
  );
}

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Carregando palavras"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: count }, (_, i) => (
        <WordCardSkeleton key={i} />
      ))}
    </div>
  );
}
