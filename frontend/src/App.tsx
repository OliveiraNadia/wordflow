import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastProvider } from './contexts/ToastContext';
import { VocabularyProvider } from './contexts/VocabularyContext';
import { DashboardPage } from './pages/DashboardPage';

// Páginas secundárias carregadas sob demanda (menos JS na primeira visita).
const VocabularyPage = lazy(() =>
  import('./pages/VocabularyPage').then((m) => ({ default: m.VocabularyPage })),
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage })),
);
const ProgressPage = lazy(() =>
  import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="vocabulario" element={<VocabularyPage />} />
        <Route path="favoritos" element={<FavoritesPage />} />
        <Route path="progresso" element={<ProgressPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <VocabularyProvider>
        <AppRoutes />
      </VocabularyProvider>
    </ToastProvider>
  );
}
