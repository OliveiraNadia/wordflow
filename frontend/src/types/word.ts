/** Contrato devolvido pelo BFF do professor: GET /ask -> RawWord[] */
export interface RawWord {
  word: string;
  description: string;
  useCase: string;
}

export type WordOrigin = 'bff' | 'openai' | 'seed';

/** Palavra normalizada usada em toda a interface. */
export interface Word extends RawWord {
  id: string;
  source: WordOrigin;
  fetchedAt: string;
}

/** Fonte de dados escolhida pelo usuário. */
export type DataSource = 'api' | 'bff';

export interface FetchResult {
  words: Word[];
  /** Presente quando a resposta veio de contingência (API própria). */
  warning?: string;
  degraded: boolean;
}

/** Resposta de GET /api/words da WordFlow API. */
export interface ApiWordsResponse {
  data: Word[];
  meta: {
    total: number;
    returned: number;
    source: WordOrigin | 'cache';
    degraded: boolean;
    warning?: string;
    generatedAt: string;
  };
}
