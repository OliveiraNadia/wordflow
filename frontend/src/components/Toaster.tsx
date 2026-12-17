import { Check, Info, TriangleAlert, X } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';

const icons = { success: Check, info: Info, error: TriangleAlert };

export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex flex-col items-center gap-2 px-4 lg:bottom-8 lg:items-end lg:pr-8"
    >
      {toasts.map((t) => {
        const Icon = icons[t.tone];
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-lg [animation:toast-in_200ms_ease-out]"
          >
            <Icon
              aria-hidden
              size={16}
              className={t.tone === 'success' ? 'text-marker' : 'text-white/80'}
            />
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="ml-1 rounded p-0.5 text-white/70 hover:text-white"
              aria-label="Fechar aviso"
            >
              <X aria-hidden size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
