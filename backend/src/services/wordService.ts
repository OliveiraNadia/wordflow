import type { Env } from '../config/env.js';
import { seedWords } from '../data/seedWords.js';
import type {
  RawWord,
  ResponseSource,
  Word,
  WordProvider,
  WordSource,
  WordsMeta,
} from '../types/word.js';
import { AppError, UpstreamError } from '../utils/AppError.js';
import { toWordId } from '../utils/normalize.js';

export interface ListOptions {
  refresh?: boolean;
  search?: string;
  limit?: number;
}

export interface ListResult {
  data: Word[];
  meta: WordsMeta;
}

export interface UpstreamStatus {
  lastSuccessAt: string | null;
  lastError: { message: string; at: string } | null;
}

type Clock = () => number;

/** Após uma falha, espera este tempo antes de tentar o BFF de novo (exceto refresh explícito). */
const RETRY_BACKOFF_MS = 30_000;

/**
 * Regras de negócio da WordFlow API:
 *  - Busca palavras nos provedores em ordem (BFF -> OpenAI opcional).
 *  - Mantém um acervo em memória (id estável derivado da palavra), acumulando lotes.
 *  - Respeita um TTL para não estourar o rate limit do BFF (20 req / 15 min).
 *  - Em falha, aplica a contingência configurada SEM esconder o problema (meta.degraded + warning).
 */
export class WordService {
  private readonly store = new Map<string, Word>();
  private lastFetchAt = 0;
  private lastFailureAt = 0;
  private lastWarning: string | undefined;
  private inflight: Promise<{ source: WordSource; added: Word[] }> | null = null;
  readonly status: UpstreamStatus = { lastSuccessAt: null, lastError: null };

  constructor(
    private readonly providers: WordProvider[],
    private readonly config: Pick<Env, 'CACHE_TTL_MS' | 'FALLBACK_MODE'>,
    private readonly now: Clock = Date.now,
  ) {}

  get size(): number {
    return this.store.size;
  }

  async list(options: ListOptions = {}): Promise<ListResult> {
    const { source, degraded, warning } = await this.ensureFresh(Boolean(options.refresh));

    let data = this.all();
    if (options.search) {
      const term = options.search.toLowerCase();
      data = data.filter(
        (w) =>
          w.word.toLowerCase().includes(term) ||
          w.description.toLowerCase().includes(term) ||
          w.useCase.toLowerCase().includes(term),
      );
    }
    const total = data.length;
    if (options.limit) data = data.slice(0, options.limit);

    return {
      data,
      meta: {
        total,
        returned: data.length,
        source,
        degraded,
        ...(warning ? { warning } : {}),
        generatedAt: new Date(this.now()).toISOString(),
      },
    };
  }

  async random(): Promise<{ data: Word; meta: Omit<WordsMeta, 'total' | 'returned'> }> {
    const { source, degraded, warning } = await this.ensureFresh(false);
    const all = this.all();
    const data = all[Math.floor(Math.random() * all.length)];
    return {
      data,
      meta: {
        source,
        degraded,
        ...(warning ? { warning } : {}),
        generatedAt: new Date(this.now()).toISOString(),
      },
    };
  }

  async getById(id: string): Promise<Word> {
    if (this.store.size === 0) await this.ensureFresh(false);
    const word = this.store.get(id);
    if (!word) throw new AppError(404, 'WORD_NOT_FOUND', `Palavra "${id}" não encontrada.`);
    return word;
  }

  /** Mais recentes primeiro. */
  private all(): Word[] {
    return [...this.store.values()].reverse();
  }

  private async ensureFresh(
    force: boolean,
  ): Promise<{ source: ResponseSource; degraded: boolean; warning?: string }> {
    const now = this.now();
    const expired = now - this.lastFetchAt >= this.config.CACHE_TTL_MS;
    const coolingDown = now - this.lastFailureAt < RETRY_BACKOFF_MS;
    if (this.store.size > 0 && ((!force && !expired) || (coolingDown && !force))) {
      return { source: 'cache', degraded: Boolean(this.lastWarning), warning: this.lastWarning };
    }

    try {
      const { source } = await this.fetchFromProviders();
      this.lastWarning =
        source === 'bff'
          ? undefined
          : 'BFF indisponível; palavras geradas pela contingência OpenAI.';
      return { source, degraded: Boolean(this.lastWarning), warning: this.lastWarning };
    } catch (err) {
      this.lastFailureAt = this.now();
      const message = (err instanceof Error ? err.message : 'Falha desconhecida').replace(
        /\.$/,
        '',
      );
      const result = this.fallback(message);
      this.lastWarning = result.warning;
      return result;
    }
  }

  /** Coalesce chamadas concorrentes para não duplicar requisições ao BFF. */
  private fetchFromProviders() {
    if (!this.inflight) {
      this.inflight = this.tryProviders().finally(() => {
        this.inflight = null;
      });
    }
    return this.inflight;
  }

  private async tryProviders(): Promise<{ source: WordSource; added: Word[] }> {
    const errors: string[] = [];
    for (const provider of this.providers) {
      try {
        const raw = await provider.fetchWords();
        const added = this.add(raw, provider.name);
        this.lastFetchAt = this.now();
        this.status.lastSuccessAt = new Date(this.now()).toISOString();
        return { source: provider.name, added };
      } catch (err) {
        errors.push(`${provider.name}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    const message = errors.join(' | ') || 'Nenhum provedor configurado.';
    this.status.lastError = { message, at: new Date(this.now()).toISOString() };
    throw new UpstreamError(message);
  }

  private fallback(reason: string): { source: ResponseSource; degraded: true; warning: string } {
    const mode = this.config.FALLBACK_MODE;
    if (mode !== 'none' && this.store.size > 0) {
      return {
        source: 'cache',
        degraded: true,
        warning: `Não foi possível obter novas palavras (${reason}). Exibindo palavras obtidas anteriormente.`,
      };
    }
    if (mode === 'seed') {
      this.add(seedWords, 'seed');
      return {
        source: 'seed',
        degraded: true,
        warning: `Serviço de IA indisponível (${reason}). Exibindo conjunto local de contingência.`,
      };
    }
    throw new UpstreamError(`Não foi possível obter palavras: ${reason}`);
  }

  private add(raw: RawWord[], source: WordSource): Word[] {
    const fetchedAt = new Date(this.now()).toISOString();
    const added: Word[] = [];
    for (const item of raw) {
      const id = toWordId(item.word);
      const existing = this.store.get(id);
      // Uma palavra "real" (bff/openai) substitui a versão de contingência.
      if (existing && !(existing.source === 'seed' && source !== 'seed')) continue;
      if (existing) this.store.delete(id);
      const word: Word = { id, ...item, source, fetchedAt };
      this.store.set(id, word);
      added.push(word);
    }
    return added;
  }
}
