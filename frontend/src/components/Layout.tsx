import { BookOpen, Highlighter, House, Trophy } from 'lucide-react';
import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useVocabulary } from '../contexts/VocabularyContext';
import { Logo } from './Logo';
import { ProgressBar } from './ProgressBar';
import { Toaster } from './Toaster';
import { SkeletonGrid } from './WordCard';

const links = [
  { to: '/', label: 'Início', icon: House, end: true },
  { to: '/vocabulario', label: 'Vocabulário', icon: BookOpen, end: false },
  { to: '/favoritos', label: 'Favoritos', icon: Highlighter, end: false },
  { to: '/progresso', label: 'Progresso', icon: Trophy, end: false },
];

export function Layout() {
  const { words, learned, favorites } = useVocabulary();
  const learnedCount = words.filter((w) => learned.includes(w.id)).length;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-ink focus:shadow"
      >
        Pular para o conteúdo
      </a>

      {/* Sidebar (desktop) */}
      <aside className="hidden bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-6 lg:py-8">
        <Logo inverted />
        <nav aria-label="Navegação principal" className="mt-10">
          <ul className="space-y-1">
            {links.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.95rem] transition-colors ${
                      isActive
                        ? 'bg-white text-ink font-semibold'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon aria-hidden size={18} strokeWidth={2} />
                  {label}
                  {to === '/favoritos' && favorites.length > 0 && (
                    <span className="ml-auto text-xs tabular-nums opacity-80">
                      {favorites.length}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto rounded-xl bg-white/8 p-4">
          <p className="text-sm text-white/85">
            {learnedCount} de {words.length} palavras aprendidas
          </p>
          <ProgressBar
            value={learnedCount}
            max={words.length}
            label="Progresso de aprendizado"
            tone="inverted"
          />
        </div>
      </aside>

      {/* Topo (mobile/tablet) */}
      <header className="flex items-center justify-between border-b border-line bg-surface px-5 py-3 lg:hidden">
        <Logo />
      </header>

      <main
        id="conteudo"
        tabIndex={-1}
        className="px-5 pt-6 pb-28 sm:px-8 lg:px-12 lg:pt-10 lg:pb-16 focus:outline-none"
      >
        <div className="mx-auto max-w-6xl">
          <Suspense fallback={<SkeletonGrid count={3} />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      {/* Navegação inferior (mobile/tablet) */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {links.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[0.72rem] ${isActive ? 'text-ink font-semibold' : 'text-muted'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`rounded-full px-4 py-1 ${isActive ? 'bg-marker-soft' : ''}`}>
                      <Icon aria-hidden size={20} />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <Toaster />
    </div>
  );
}
