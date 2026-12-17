import { z } from 'zod';
import type { RawWord } from '../types/word.js';

/** Remove tags HTML e caracteres de controle e colapsa espaços. */
export function sanitizeText(value: string): string {
  return (
    value
      .replace(/<[^>]*>/g, '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** Gera um id estável e legível a partir da palavra: "Take off" -> "take-off". */
export function toWordId(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const rawWordSchema = z.object({
  word: z.string().min(1).max(80),
  description: z.string().min(1).max(600),
  useCase: z.string().min(1).max(600),
});

/**
 * Camada de normalização: aceita a resposta crua de um provedor, descarta itens
 * que não respeitam o contrato {word, description, useCase} e sanitiza o texto.
 * Também aceita o array embrulhado em { words: [...] } (formato usado na contingência OpenAI).
 */
export function normalizeRawWords(payload: unknown): { words: RawWord[]; discarded: number } {
  const list = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === 'object' &&
        Array.isArray((payload as { words?: unknown }).words)
      ? (payload as { words: unknown[] }).words
      : null;

  if (!list) return { words: [], discarded: 0 };

  const words: RawWord[] = [];
  let discarded = 0;
  for (const item of list) {
    const parsed = rawWordSchema.safeParse(item);
    if (!parsed.success) {
      discarded++;
      continue;
    }
    const clean = {
      word: sanitizeText(parsed.data.word),
      description: sanitizeText(parsed.data.description),
      useCase: sanitizeText(parsed.data.useCase),
    };
    if (clean.word && clean.description && clean.useCase && toWordId(clean.word)) words.push(clean);
    else discarded++;
  }
  return { words, discarded };
}
