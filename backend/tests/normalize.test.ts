import { describe, expect, it } from 'vitest';
import { normalizeRawWords, sanitizeText, toWordId } from '../src/utils/normalize.js';

describe('normalize utils', () => {
  it('gera ids em formato slug', () => {
    expect(toWordId('Take off')).toBe('take-off');
    expect(toWordId('  Café!  ')).toBe('cafe');
  });

  it('remove tags e caracteres de controle', () => {
    expect(sanitizeText('<i>hello</i>\n\tworld')).toBe('hello world');
  });

  it('aceita array puro ou embrulhado em { words }', () => {
    const item = { word: 'a', description: 'b', useCase: 'c' };
    expect(normalizeRawWords([item]).words).toHaveLength(1);
    expect(normalizeRawWords({ words: [item] }).words).toHaveLength(1);
    expect(normalizeRawWords({ error: 'x' }).words).toHaveLength(0);
    expect(normalizeRawWords([{ word: 1 }]).discarded).toBe(1);
  });
});
