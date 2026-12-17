const trimSlash = (url: string) => url.replace(/\/+$/, '');

export const config = {
  /** WordFlow API (backend próprio). Vazio = fonte indisponível. */
  apiUrl: trimSlash(import.meta.env.VITE_API_URL ?? ''),
  /** BFF disponibilizado em aula. */
  bffUrl: import.meta.env.VITE_BFF_URL || 'https://one1aojr-bff.onrender.com/ask',
  /** Render (plano free) pode levar ~50 s para "acordar". */
  requestTimeoutMs: 75_000,
};
