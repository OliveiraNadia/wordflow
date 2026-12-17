import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Feedback';
import { WordGrid } from '../components/WordCard';
import { useVocabulary } from '../contexts/VocabularyContext';

export function FavoritesPage() {
  const { words, isFavorite } = useVocabulary();
  const favorites = words.filter((w) => isFavorite(w.id));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Favoritos
        </h1>
        <p className="mt-2 text-muted">As palavras que você destacou para revisar com calma.</p>
      </header>
      {favorites.length === 0 ? (
        <EmptyState
          title="Nenhuma palavra favoritada"
          action={
            <Link
              to="/vocabulario"
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft"
            >
              Explorar vocabulário
            </Link>
          }
        >
          Use o botão “Favoritar” em qualquer palavra para guardá-la aqui.
        </EmptyState>
      ) : (
        <WordGrid words={favorites} />
      )}
    </div>
  );
}
