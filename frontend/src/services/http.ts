export type ApiErrorKind = 'timeout' | 'network' | 'http' | 'rate-limit' | 'invalid-response';

/** Erro de comunicação com mensagem pronta para a interface. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

export async function getJson<T = unknown>(
  url: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: combined,
    });
  } catch (err) {
    if (timeout.aborted) {
      throw new ApiError(
        'timeout',
        'O servidor demorou demais para responder. Tente novamente em instantes.',
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError('network', 'Não foi possível conectar ao servidor. Verifique sua conexão.');
  }

  if (response.status === 429) {
    throw new ApiError(
      'rate-limit',
      'Limite de requisições atingido. Aguarde alguns minutos antes de buscar novas palavras.',
      429,
    );
  }
  if (!response.ok) {
    throw new ApiError(
      'http',
      `O servidor respondeu com erro (${response.status}). Tente novamente.`,
      response.status,
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('invalid-response', 'O servidor enviou uma resposta em formato inesperado.');
  }
}
