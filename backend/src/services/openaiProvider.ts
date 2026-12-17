import type { RawWord, WordProvider } from '../types/word.js';
import { UpstreamError } from '../utils/AppError.js';
import { normalizeRawWords } from '../utils/normalize.js';
import type { FetchFn } from './bffProvider.js';

const SYSTEM_PROMPT = 'Responda somente questões relacionadas ao ensino de inglês.';
const USER_PROMPT =
  'Elabore 5 palavras distintas em inglês, com significado em português e um exemplo de uso em inglês. ' +
  'Responda apenas com JSON no formato {"words":[{"word":"","description":"","useCase":""}]}.';

/**
 * Contingência opcional: chama a OpenAI diretamente (mesmo prompt-base do BFF do professor)
 * quando o BFF está fora do ar. Só é ativada se OPENAI_API_KEY estiver configurada no servidor.
 */
export class OpenAIProvider implements WordProvider {
  readonly name = 'openai' as const;

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly timeoutMs: number,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async fetchWords(): Promise<RawWord[]> {
    let response: Response;
    try {
      response = await this.fetchFn('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: this.model,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: USER_PROMPT },
          ],
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new UpstreamError('OpenAI indisponível.');
    }
    if (!response.ok) throw new UpstreamError(`OpenAI respondeu com status ${response.status}.`);

    try {
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const content = data.choices?.[0]?.message?.content ?? '';
      const { words } = normalizeRawWords(JSON.parse(content));
      if (words.length === 0) throw new Error('empty');
      return words;
    } catch {
      throw new UpstreamError('OpenAI retornou uma resposta fora do contrato esperado.');
    }
  }
}
