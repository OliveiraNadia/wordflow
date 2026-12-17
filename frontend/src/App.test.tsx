import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { STORAGE_KEYS } from './contexts/VocabularyContext';
import { bffWords, jsonResponse, mockFetch, renderApp } from './test/utils';

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Dashboard', () => {
  it('renderiza identidade, palavra do dia e resumo após carregar do BFF', async () => {
    mockFetch(jsonResponse(bffWords));
    renderApp('/');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Seu vocabulário em inglês' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('English Vocabulary Learning Platform').length).toBeGreaterThan(0);

    await waitFor(() => expect(screen.getByTestId('stat-total')).toHaveTextContent('3'));
    const wod = screen.getByRole('region', { name: 'Palavra do dia' });
    expect(within(wod).getAllByText(/achieve|curious|borrow/).length).toBeGreaterThan(0);
    expect(screen.getByTestId('stat-favorites')).toHaveTextContent('0');
    expect(screen.getByTestId('stat-learned')).toHaveTextContent('0');
    expect(screen.getByRole('link', { name: /Abrir vocabulário/ })).toHaveAttribute(
      'href',
      '/vocabulario',
    );
  });

  it('mostra erro com opção de tentar novamente quando o BFF falha', async () => {
    const fetchMock = mockFetch(jsonResponse({ error: 'x' }, 500), jsonResponse(bffWords));
    renderApp('/');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('erro (500)');

    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));
    await waitFor(() => expect(screen.getByTestId('stat-total')).toHaveTextContent('3'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('Vocabulário', () => {
  it('exibe skeleton durante o carregamento e depois os cards com word, description e useCase', async () => {
    let resolve!: (r: Response) => void;
    mockFetch(() => new Promise<Response>((r) => (resolve = r)));
    renderApp('/vocabulario');

    expect(screen.getByRole('status', { name: 'Carregando palavras' })).toBeInTheDocument();
    resolve(jsonResponse(bffWords));

    const card = await screen.findByRole('article', { name: 'borrow' });
    expect(within(card).getByText('Pegar algo emprestado.')).toBeInTheDocument();
    expect(within(card).getByText('Can I borrow your dictionary?')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });

  it('pesquisa entre as palavras carregadas e mostra estado vazio', async () => {
    mockFetch(jsonResponse(bffWords));
    renderApp('/vocabulario');
    await screen.findByRole('article', { name: 'achieve' });

    const search = screen.getByRole('searchbox', { name: 'Pesquisar palavras' });
    await userEvent.type(search, 'dictionary');
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
    expect(screen.getByRole('article', { name: 'borrow' })).toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    expect(await screen.findByText(/Nada encontrado/)).toBeInTheDocument();
  });

  it('busca novo lote e mostra feedback de sucesso', async () => {
    mockFetch(
      jsonResponse(bffWords),
      jsonResponse([
        { word: 'whisper', description: 'Sussurrar.', useCase: 'They had to whisper.' },
      ]),
    );
    renderApp('/vocabulario');
    await screen.findByRole('article', { name: 'achieve' });

    await userEvent.click(screen.getByRole('button', { name: 'Buscar novas palavras' }));
    expect(await screen.findByText('1 palavra nova adicionada')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(4);
  });
});

describe('Favoritos e aprendidas', () => {
  it('adiciona e remove favoritos, persistindo no localStorage', async () => {
    mockFetch(jsonResponse(bffWords));
    renderApp('/vocabulario');
    const card = await screen.findByRole('article', { name: 'curious' });

    await userEvent.click(within(card).getByRole('button', { name: 'Favoritar' }));
    expect(within(card).getByRole('button', { name: 'Nos favoritos' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites)!)).toEqual(['curious']);
    expect(screen.getByText('“curious” destacada nos favoritos')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('link', { name: /Favoritos/ })[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Favoritos' })).toBeInTheDocument();
    const favCard = screen.getByRole('article', { name: 'curious' });
    await userEvent.click(within(favCard).getByRole('button', { name: 'Nos favoritos' }));
    expect(await screen.findByText('Nenhuma palavra favoritada')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites)!)).toEqual([]);
  });

  it('marca palavras como aprendidas e atualiza o progresso', async () => {
    mockFetch(jsonResponse(bffWords));
    renderApp('/vocabulario');
    const card = await screen.findByRole('article', { name: 'achieve' });
    await userEvent.click(within(card).getByRole('button', { name: 'Marcar como aprendida' }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.learned)!)).toEqual(['achieve']);

    await userEvent.click(screen.getAllByRole('link', { name: /Progresso/ })[0]);
    expect(await screen.findByText('33%')).toBeInTheDocument();
    expect(screen.getByText('1 aprendidas, 2 para revisar')).toBeInTheDocument();
  });

  it('restaura o acervo do localStorage sem nova chamada quando recente', async () => {
    const fetchMock = mockFetch(jsonResponse(bffWords));
    localStorage.setItem(
      STORAGE_KEYS.words,
      JSON.stringify([
        {
          id: 'eager',
          word: 'eager',
          description: 'Ansioso',
          useCase: 'I am eager.',
          source: 'bff',
          fetchedAt: '',
        },
      ]),
    );
    localStorage.setItem(STORAGE_KEYS.lastFetch, JSON.stringify(Date.now()));
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(['eager']));
    renderApp('/favoritos');

    expect(screen.getByRole('article', { name: 'eager' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
