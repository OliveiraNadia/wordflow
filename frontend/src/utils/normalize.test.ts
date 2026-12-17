import type { Word } from '../types/word';
import { matchesSearch, mergeWords, normalizeWords, pickWordOfDay, toWordId } from './normalize';

const w = (id: string): Word => ({
  id,
  word: id,
  description: `desc ${id}`,
  useCase: `use ${id}`,
  source: 'bff',
  fetchedAt: '',
});

describe('normalize', () => {
  it('normaliza a resposta do BFF e descarta itens inválidos', () => {
    const result = normalizeWords(
      [
        { word: ' Take  off ', description: 'Decolar', useCase: 'The plane took off.' },
        { word: 'x' },
        null,
      ],
      'bff',
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 'take-off', word: 'Take off', source: 'bff' });
  });

  it('retorna lista vazia para formatos inesperados', () => {
    expect(normalizeWords({ error: 'x' }, 'bff')).toEqual([]);
  });

  it('gera ids slug', () => expect(toWordId('Café au lait!')).toBe('cafe-au-lait'));

  it('mescla sem duplicar e mantém os novos no topo', () => {
    const merged = mergeWords([w('a'), w('b')], [w('c'), w('a')]);
    expect(merged.map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });

  it('pesquisa em palavra, descrição e exemplo', () => {
    expect(matchesSearch(w('borrow'), 'BOR')).toBe(true);
    expect(matchesSearch(w('borrow'), 'use borrow')).toBe(true);
    expect(matchesSearch(w('borrow'), 'zebra')).toBe(false);
  });

  it('escolhe a mesma palavra do dia para a mesma data', () => {
    const list = [w('a'), w('b'), w('c')];
    const d = new Date('2026-12-17T12:00:00Z');
    expect(pickWordOfDay(list, d)).toEqual(pickWordOfDay([...list].reverse(), d));
    expect(pickWordOfDay([], d)).toBeUndefined();
  });
});
