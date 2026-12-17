import { CloudOff, Hourglass, RefreshCw, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useVocabulary } from '../contexts/VocabularyContext';

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      <h3 className="font-serif text-xl font-semibold text-ink">{title}</h3>
      {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-danger/30 bg-danger-soft p-5 sm:flex-row sm:items-center"
    >
      <CloudOff aria-hidden className="shrink-0 text-danger" size={22} />
      <div className="flex-1">
        <p className="font-semibold text-danger">Não foi possível buscar palavras</p>
        <p className="mt-0.5 text-sm text-text">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 self-start rounded-full bg-danger px-4 py-2 text-sm font-medium text-white hover:bg-danger/90 sm:self-auto"
        >
          <RefreshCw aria-hidden size={15} /> Tentar novamente
        </button>
      )}
    </div>
  );
}

/** Aviso de contingência (resposta degradada) e de servidor "acordando". */
export function ConnectionNotices() {
  const { warning, isSlow, status } = useVocabulary();
  return (
    <>
      {status === 'loading' && isSlow && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl bg-marker-soft px-4 py-3 text-sm text-ink"
        >
          <Hourglass aria-hidden size={16} />O servidor está iniciando (hospedagem gratuita). A
          primeira busca pode levar até um minuto.
        </p>
      )}
      {warning && status !== 'loading' && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-marker bg-marker-soft px-4 py-3 text-sm text-ink"
        >
          <TriangleAlert aria-hidden size={16} className="mt-0.5 shrink-0" />
          <span>
            <strong className="font-semibold">Modo de contingência.</strong> {warning}
          </span>
        </p>
      )}
    </>
  );
}

export function FetchButton({ variant = 'primary' }: { variant?: 'primary' | 'secondary' }) {
  const { loadMore, status } = useVocabulary();
  const loading = status === 'loading';
  return (
    <button
      type="button"
      onClick={() => void loadMore()}
      disabled={loading}
      aria-busy={loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors disabled:cursor-wait disabled:opacity-70 ${
        variant === 'primary'
          ? 'bg-ink text-white hover:bg-ink-soft'
          : 'border border-ink/20 bg-surface text-ink hover:border-ink'
      }`}
    >
      <RefreshCw aria-hidden size={16} className={loading ? 'animate-spin' : ''} />
      {loading ? 'Buscando palavras…' : 'Buscar novas palavras'}
    </button>
  );
}
