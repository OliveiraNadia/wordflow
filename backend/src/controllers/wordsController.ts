import type { RequestHandler } from 'express';
import { z } from 'zod';
import type { WordService } from '../services/wordService.js';

const listQuerySchema = z
  .object({
    refresh: z
      .enum(['true', 'false', '1', '0'])
      .optional()
      .transform((v) => v === 'true' || v === '1'),
    search: z.string().trim().min(1).max(50).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

const idParamSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id deve estar no formato slug (ex.: "take-off")'),
});

export function createWordsController(service: WordService) {
  const list: RequestHandler = async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const result = await service.list(query);
    res.json(result);
  };

  const random: RequestHandler = async (_req, res) => {
    res.json(await service.random());
  };

  const getById: RequestHandler = async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    res.json({ data: await service.getById(id) });
  };

  return { list, random, getById };
}
