import { bffWords, jsonResponse, mockFetch } from '../test/utils';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('fetchFromBff', () => {
  it('chama o BFF da aula com GET e sem parâmetros', async () => {
    const fetchMock = mockFetch(jsonResponse(bffWords));
    const { fetchFromBff } = await import('./wordService');
    const result = await fetchFromBff();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://one1aojr-bff.onrender.com/ask',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(result.words.map((w) => w.id)).toEqual(['achieve', 'curious', 'borrow']);
    expect(result.degraded).toBe(false);
  });

  it('rejeita respostas fora do contrato', async () => {
    mockFetch(jsonResponse({ error: 'Erro ao consultar o OpenAI' }));
    const { fetchFromBff } = await import('./wordService');
    await expect(fetchFromBff()).rejects.toMatchObject({ kind: 'invalid-response' });
  });

  it('traduz 429 em mensagem de limite de requisições', async () => {
    mockFetch(jsonResponse({ error: 'Muitas requisições' }, 429));
    const { fetchFromBff } = await import('./wordService');
    await expect(fetchFromBff()).rejects.toMatchObject({ kind: 'rate-limit', status: 429 });
  });

  it('traduz falha de rede', async () => {
    mockFetch(new TypeError('Failed to fetch'));
    const { fetchFromBff } = await import('./wordService');
    const err = await fetchFromBff().catch((e) => e);
    expect(err.name).toBe('ApiError');
    expect(err.kind).toBe('network');
  });
});

describe('fetchFromApi', () => {
  it('consome GET /api/words?refresh=true e repassa o aviso de contingência', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.test/');
    const fetchMock = mockFetch(
      jsonResponse({
        data: [
          {
            id: 'eager',
            word: 'eager',
            description: 'Ansioso',
            useCase: 'I am eager.',
            source: 'seed',
            fetchedAt: '',
          },
        ],
        meta: {
          total: 1,
          returned: 1,
          source: 'seed',
          degraded: true,
          warning: 'BFF fora',
          generatedAt: '',
        },
      }),
    );
    const { fetchFromApi } = await import('./wordService');
    const result = await fetchFromApi();

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/api/words?refresh=true&limit=100');
    expect(result).toMatchObject({ degraded: true, warning: 'BFF fora' });
    expect(result.words[0].word).toBe('eager');
  });

  it('falha de forma explícita quando a URL não está configurada', async () => {
    vi.stubEnv('VITE_API_URL', '');
    const { fetchFromApi } = await import('./wordService');
    await expect(fetchFromApi()).rejects.toThrow(/VITE_API_URL/);
  });
});
