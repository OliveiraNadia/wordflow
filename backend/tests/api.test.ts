import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { bffPayload, jsonResponse, testEnv } from './helpers.js';

function appWith(fetchImpl: typeof fetch, envOverrides = {}) {
  const fetchFn = vi.fn(fetchImpl);
  const app = createApp({ env: testEnv(envOverrides), fetchFn });
  return { app, fetchFn };
}

describe('GET /health', () => {
  it('responde status ok', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload));
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('upstream');
  });
});

describe('GET /api/words', () => {
  it('consome o BFF via GET e devolve palavras normalizadas com id', async () => {
    const { app, fetchFn } = appWith(async () => jsonResponse(bffPayload));
    const res = await request(app).get('/api/words');

    expect(res.status).toBe(200);
    expect(fetchFn).toHaveBeenCalledWith(
      'https://bff.test/ask',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(res.body.meta).toMatchObject({ source: 'bff', degraded: false, total: 3 });
    expect(res.body.data[0]).toEqual(
      expect.objectContaining({ id: expect.any(String), word: expect.any(String), source: 'bff' }),
    );
    expect(res.body.data.map((w: { id: string }) => w.id).sort()).toEqual([
      'achieve',
      'borrow',
      'curious',
    ]);
  });

  it('reaproveita o cache dentro do TTL e busca novo lote com refresh=true', async () => {
    const { app, fetchFn } = appWith(async () => jsonResponse(bffPayload));
    await request(app).get('/api/words');
    const cached = await request(app).get('/api/words');
    expect(cached.body.meta.source).toBe('cache');
    expect(fetchFn).toHaveBeenCalledTimes(1);

    await request(app).get('/api/words?refresh=true');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('filtra por search e respeita limit', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload));
    const res = await request(app).get('/api/words?search=dictionary');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].word).toBe('borrow');

    const limited = await request(app).get('/api/words?limit=2');
    expect(limited.body.data).toHaveLength(2);
    expect(limited.body.meta.total).toBe(3);
  });

  it('valida parâmetros de entrada', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload));
    const res = await request(app).get('/api/words?limit=999');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');

    const unknown = await request(app).get('/api/words?foo=bar');
    expect(unknown.status).toBe(400);
  });

  it('sanitiza HTML vindo do upstream e descarta itens fora do contrato', async () => {
    const { app } = appWith(async () =>
      jsonResponse([
        { word: '<b>brave</b>', description: 'Corajoso <script>x</script>', useCase: 'Be brave.' },
        { word: 'missing-fields' },
      ]),
    );
    const res = await request(app).get('/api/words');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      id: 'brave',
      word: 'brave',
      description: 'Corajoso x',
    });
  });

  it('sinaliza contingência (seed) quando o BFF falha e não há cache', async () => {
    const { app } = appWith(async () => jsonResponse({ error: 'Erro ao consultar o OpenAI' }, 500));
    const res = await request(app).get('/api/words');
    expect(res.status).toBe(200);
    expect(res.body.meta.source).toBe('seed');
    expect(res.body.meta.degraded).toBe(true);
    expect(res.body.meta.warning).toMatch(/status 500/);
    expect(res.body.data.every((w: { source: string }) => w.source === 'seed')).toBe(true);
  });

  it('usa o cache como contingência quando o BFF cai depois de já ter respondido', async () => {
    let call = 0;
    const { app } = appWith(async () =>
      ++call === 1 ? jsonResponse(bffPayload) : jsonResponse({ error: 'x' }, 429),
    );
    await request(app).get('/api/words');
    const res = await request(app).get('/api/words?refresh=true');
    expect(res.body.meta).toMatchObject({ source: 'cache', degraded: true });
    expect(res.body.meta.warning).toMatch(/429/);
    expect(res.body.data).toHaveLength(3);
  });

  it('retorna 502 sem mascarar a falha quando FALLBACK_MODE=none', async () => {
    const { app } = appWith(
      async () => {
        throw new TypeError('fetch failed');
      },
      { FALLBACK_MODE: 'none' },
    );
    const res = await request(app).get('/api/words');
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('UPSTREAM_ERROR');
  });

  it('usa a OpenAI como segunda fonte quando a chave está configurada', async () => {
    const { app } = appWith(
      async (input) => {
        if (String(input).includes('openai.com')) {
          return jsonResponse({
            choices: [{ message: { content: JSON.stringify({ words: bffPayload.slice(0, 1) }) } }],
          });
        }
        return jsonResponse({}, 503);
      },
      { OPENAI_API_KEY: 'sk-test' },
    );
    const res = await request(app).get('/api/words');
    expect(res.body.meta).toMatchObject({ source: 'openai', degraded: true });
    expect(res.body.data[0].source).toBe('openai');
  });
});

describe('GET /api/words/random', () => {
  it('devolve uma palavra', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload));
    const res = await request(app).get('/api/words/random');
    expect(res.status).toBe(200);
    expect(bffPayload.map((w) => w.word)).toContain(res.body.data.word);
  });
});

describe('GET /api/words/:id', () => {
  it('encontra a palavra pelo id', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload));
    const res = await request(app).get('/api/words/curious');
    expect(res.status).toBe(200);
    expect(res.body.data.word).toBe('curious');
  });

  it('retorna 404 para id inexistente e 400 para id inválido', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload));
    expect((await request(app).get('/api/words/zebra')).status).toBe(404);
    const bad = await request(app).get('/api/words/Not%20Valid');
    expect(bad.status).toBe(400);
  });
});

describe('rotas desconhecidas e CORS', () => {
  it('retorna 404 padronizado', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload));
    const res = await request(app).get('/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('libera apenas as origens configuradas', async () => {
    const { app } = appWith(async () => jsonResponse(bffPayload), {
      ALLOWED_ORIGINS: 'https://wordflow.app',
    });
    const ok = await request(app).get('/health').set('Origin', 'https://wordflow.app');
    expect(ok.headers['access-control-allow-origin']).toBe('https://wordflow.app');
    const blocked = await request(app).get('/health').set('Origin', 'https://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});
