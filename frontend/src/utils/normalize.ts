import type { RawWord, Word, WordOrigin } from '../types/word';

export function toWordId(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

function isRawWord(item: unknown): item is RawWord {
  if (!item || typeof item !== 'object') return false;
  const w = item as Record<string, unknown>;
  return Boolean(clean(w.word) && clean(w.description) && clean(w.useCase));
}

/**
 * Camada de normalização da resposta do BFF: valida o contrato {word, description, useCase},
 * descarta itens inválidos e gera um id estável a partir da palavra.
 */
export function normalizeWords(payload: unknown, source: WordOrigin, now = new Date()): Word[] {
  if (!Array.isArray(payload)) return [];
  const fetchedAt = now.toISOString();
  return payload.filter(isRawWord).flatMap((item) => {
    const word = clean(item.word);
    const id = toWordId(word);
    if (!id) return [];
    return [
      {
        id,
        word,
        description: clean(item.description),
        useCase: clean(item.useCase),
        source,
        fetchedAt,
      },
    ];
  });
}

/** Junta listas sem duplicar ids; itens novos ficam no topo. */
export function mergeWords(current: Word[], incoming: Word[], max = 300): Word[] {
  const seen = new Set<string>();
  const result: Word[] = [];
  for (const w of [...incoming, ...current]) {
    if (seen.has(w.id)) continue;
    seen.add(w.id);
    result.push(w);
  }
  return result.slice(0, max);
}

export function matchesSearch(word: Word, term: string): boolean {
  const q = term.trim().toLowerCase();
  if (!q) return true;
  return [word.word, word.description, word.useCase].some((t) => t.toLowerCase().includes(q));
}

/** Escolha determinística por dia (mesma palavra o dia inteiro). */
export function pickWordOfDay(words: Word[], date = new Date()): Word | undefined {
  if (words.length === 0) return undefined;
  const key = date.toISOString().slice(0, 10);
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const sorted = [...words].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[hash % sorted.length];
}
