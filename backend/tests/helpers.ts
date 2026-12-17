import { loadEnv, type Env } from '../src/config/env.js';

export const bffPayload = [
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

export function testEnv(overrides: Partial<Record<keyof Env, string>> = {}): Env {
  return loadEnv({
    NODE_ENV: 'test',
    BFF_URL: 'https://bff.test/ask',
    BFF_TIMEOUT_MS: '1000',
    CACHE_TTL_MS: '60000',
    FALLBACK_MODE: 'seed',
    ...overrides,
  });
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
