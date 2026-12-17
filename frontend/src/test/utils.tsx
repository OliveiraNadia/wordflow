import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { ToastProvider } from '../contexts/ToastContext';
import { VocabularyProvider } from '../contexts/VocabularyContext';

export const bffWords = [
  {
    word: 'achieve',
    description: 'Alcançar algo por meio de esforço.',
    useCase: 'She worked hard to achieve her goals.',
  },
  {
    word: 'curious',
    description: 'Curioso; interessado em aprender.',
    useCase: 'The curious student asked many questions.',
  },
  {
    word: 'borrow',
    description: 'Pegar algo emprestado.',
    useCase: 'Can I borrow your dictionary?',
  },
];

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function mockFetch(...responses: Array<Response | Error | (() => Promise<Response>)>) {
  const fn = vi.fn();
  for (const r of responses) {
    if (r instanceof Error) fn.mockRejectedValueOnce(r);
    else if (typeof r === 'function') fn.mockImplementationOnce(r);
    else fn.mockResolvedValueOnce(r);
  }
  vi.stubGlobal('fetch', fn);
  return fn;
}

export function renderApp(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <VocabularyProvider>
          <AppRoutes />
        </VocabularyProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}
