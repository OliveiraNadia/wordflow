import type { RawWord, WordProvider } from '../types/word.js';
import { UpstreamError } from '../utils/AppError.js';
import { normalizeRawWords } from '../utils/normalize.js';

export type FetchFn = typeof fetch;

/**
 * Cliente do BFF do professor.
 * Contrato verificado no código-fonte (branch 06-configure-actions) e no endpoint publicado:
 *   GET /ask  (sem parâmetros nem corpo) -> 200 [{ word, description, useCase }] (5 itens)
 *                                          -> 500 { error } quando a OpenAI falha
 *                                          -> 429 { error } acima de 20 req / 15 min por IP
 */
export class BffProvider implements WordProvider {
  readonly name = 'bff' as const;

  constructor(
    private readonly url: string,
    private readonly timeoutMs: number,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async fetchWords(): Promise<RawWord[]> {
    let response: Response;
    try {
      response = await this.fetchFn(this.url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      const reason = err instanceof Error && err.name === 'TimeoutError' ? 'timeout' : 'network';
      throw new UpstreamError(`BFF indisponível (${reason}).`, { reason });
    }

    if (!response.ok) {
      throw new UpstreamError(`BFF respondeu com status ${response.status}.`, {
        status: response.status,
      });
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new UpstreamError('BFF retornou um corpo que não é JSON válido.');
    }

    const { words } = normalizeRawWords(body);
    if (words.length === 0) {
      throw new UpstreamError('BFF retornou uma resposta fora do contrato esperado.');
    }
    return words;
  }
}
