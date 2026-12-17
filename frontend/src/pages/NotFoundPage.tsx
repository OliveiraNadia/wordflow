import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Feedback';

export function NotFoundPage() {
  return (
    <div className="pt-6">
      <h1 className="sr-only">Página não encontrada</h1>
      <EmptyState
        title="Esta página não existe"
        action={
          <Link to="/" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white">
            Voltar ao início
          </Link>
        }
      >
        Verifique o endereço ou volte para a página inicial.
      </EmptyState>
    </div>
  );
}
