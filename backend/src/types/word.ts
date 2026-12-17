/** Formato bruto devolvido pelo BFF do professor. */
export interface RawWord {
  word: string;
  description: string;
  useCase: string;
}

/** Origem de uma palavra servida pela WordFlow API. */
export type WordSource = 'bff' | 'openai' | 'seed';

/** Palavra normalizada exposta pela WordFlow API. */
export interface Word extends RawWord {
  id: string;
  source: WordSource;
  fetchedAt: string;
}

/** De onde veio a resposta atual (cache = palavras já obtidas anteriormente). */
export type ResponseSource = WordSource | 'cache';

export interface WordsMeta {
  total: number;
  returned: number;
  source: ResponseSource;
  degraded: boolean;
  warning?: string;
  generatedAt: string;
}

/** Provedor externo de palavras (BFF, OpenAI...). */
export interface WordProvider {
  readonly name: Exclude<WordSource, 'seed'>;
  fetchWords(): Promise<RawWord[]>;
}
