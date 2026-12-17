import { Router } from 'express';
import { createWordsController } from '../controllers/wordsController.js';
import type { WordService } from '../services/wordService.js';

export function createRouter(service: WordService, startedAt: number): Router {
  const router = Router();
  const words = createWordsController(service);

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      wordsInMemory: service.size,
      upstream: service.status,
    });
  });

  router.get('/api/words', words.list);
  // /random precisa vir antes de /:id
  router.get('/api/words/random', words.random);
  router.get('/api/words/:id', words.getById);

  return router;
}
