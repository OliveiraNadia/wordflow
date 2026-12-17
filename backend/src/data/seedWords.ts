import type { RawWord } from '../types/word.js';

/**
 * Conjunto local curado, usado SOMENTE como contingência (FALLBACK_MODE=seed) quando
 * o BFF e a OpenAI estão indisponíveis e ainda não há nada em cache.
 * Toda resposta que usa estes dados é marcada com source "seed" e meta.degraded = true.
 */
export const seedWords: RawWord[] = [
  {
    word: 'resilient',
    description: 'Resiliente; capaz de se recuperar rapidamente de dificuldades.',
    useCase: 'Children are often more resilient than adults think.',
  },
  {
    word: 'thorough',
    description: 'Minucioso; feito com atenção a todos os detalhes.',
    useCase: 'The doctor gave me a thorough examination.',
  },
  {
    word: 'meanwhile',
    description: 'Enquanto isso; no mesmo intervalo de tempo.',
    useCase: 'Dinner will be ready soon. Meanwhile, set the table.',
  },
  {
    word: 'eager',
    description: 'Ansioso, animado; com forte desejo de fazer algo.',
    useCase: 'She was eager to start her new job.',
  },
  {
    word: 'figure out',
    description: 'Descobrir, entender ou resolver algo depois de pensar.',
    useCase: 'I can’t figure out how this machine works.',
  },
  {
    word: 'awkward',
    description: 'Constrangedor ou desajeitado; que causa desconforto.',
    useCase: 'There was an awkward silence after his joke.',
  },
  {
    word: 'reliable',
    description: 'Confiável; que funciona ou se comporta bem de forma consistente.',
    useCase: 'We need a reliable internet connection for the meeting.',
  },
  {
    word: 'overwhelmed',
    description: 'Sobrecarregado; com emoções ou tarefas demais para lidar.',
    useCase: 'I felt overwhelmed by all the emails on Monday.',
  },
];
