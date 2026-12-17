import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  ALLOWED_ORIGINS: z.string().default('*'),
  BFF_URL: z.url().default('https://one1aojr-bff.onrender.com/ask'),
  BFF_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),
  CACHE_TTL_MS: z.coerce.number().int().nonnegative().default(300_000),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  FALLBACK_MODE: z.enum(['cache', 'seed', 'none']).default('seed'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Variáveis de ambiente inválidas: ${details}`);
  }
  return parsed.data;
}

export function parseOrigins(value: string): string[] | '*' {
  const list = value
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return list.includes('*') || list.length === 0 ? '*' : list;
}
