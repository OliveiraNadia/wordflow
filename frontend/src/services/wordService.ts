import type { ApiWordsResponse, DataSource, FetchResult } from '../types/word';
import { normalizeWords } from '../utils/normalize';
import { config } from './config';
import { ApiError, getJson } from './http';

/** BFF da aula: GET /ask, sem parâmetros. Retorna 5 palavras novas por chamada. */
export async function fetchFromBff(signal?: AbortSignal): Promise<FetchResult> {
  const payload = await getJson(config.bffUrl, config.requestTimeoutMs, signal);
  const words = normalizeWords(payload, 'bff');
  if (words.length === 0) {
    throw new ApiError(
      'invalid-response',
      'O BFF respondeu, mas sem palavras no formato esperado.',
    );
  }
  return { words, degraded: false };
}

/** WordFlow API (backend próprio): GET /api/words?refresh=true traz um novo lote. */
export async function fetchFromApi(signal?: AbortSignal): Promise<FetchResult> {
  if (!config.apiUrl) {
    throw new ApiError('network', 'A URL da WordFlow API não foi configurada (VITE_API_URL).');
  }
  const body = await getJson<ApiWordsResponse>(
    `${config.apiUrl}/api/words?refresh=true&limit=100`,
    config.requestTimeoutMs,
    signal,
  );
  if (!body || !Array.isArray(body.data) || !body.meta) {
    throw new ApiError('invalid-response', 'A WordFlow API respondeu em formato inesperado.');
  }
  const words = body.data.filter((w) => w && w.id && w.word && w.description && w.useCase);
  return { words, degraded: body.meta.degraded, warning: body.meta.warning };
}

export function fetchWords(source: DataSource, signal?: AbortSignal): Promise<FetchResult> {
  return source === 'api' ? fetchFromApi(signal) : fetchFromBff(signal);
}
