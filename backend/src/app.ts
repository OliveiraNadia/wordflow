import cors from 'cors';
import express, { type Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { type Env, parseOrigins } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createRouter } from './routes/index.js';
import { BffProvider, type FetchFn } from './services/bffProvider.js';
import { OpenAIProvider } from './services/openaiProvider.js';
import { WordService } from './services/wordService.js';
import type { WordProvider } from './types/word.js';

export interface AppDeps {
  env: Env;
  fetchFn?: FetchFn;
  /** Permite injetar provedores/serviço em testes. */
  service?: WordService;
}

export function buildProviders(env: Env, fetchFn: FetchFn = fetch): WordProvider[] {
  const providers: WordProvider[] = [new BffProvider(env.BFF_URL, env.BFF_TIMEOUT_MS, fetchFn)];
  if (env.OPENAI_API_KEY) {
    providers.push(
      new OpenAIProvider(env.OPENAI_API_KEY, env.OPENAI_MODEL, env.BFF_TIMEOUT_MS, fetchFn),
    );
  }
  return providers;
}

export function createApp({ env, fetchFn, service }: AppDeps): Express {
  const app = express();
  const wordService = service ?? new WordService(buildProviders(env, fetchFn), env);

  app.set('trust proxy', 1); // atrás do proxy do Render
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: parseOrigins(env.ALLOWED_ORIGINS),
      methods: ['GET'],
      allowedHeaders: ['Content-Type', 'Accept'],
    }),
  );
  app.use(express.json({ limit: '10kb' }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: env.NODE_ENV === 'test' ? 1000 : 60,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: {
        error: {
          code: 'RATE_LIMITED',
          message: 'Muitas requisições. Tente novamente em instantes.',
        },
      },
    }),
  );

  app.get('/', (_req, res) => {
    res.json({
      name: 'WordFlow API',
      docs: 'Consulte docs/API.md no repositório do projeto',
      endpoints: ['GET /health', 'GET /api/words', 'GET /api/words/random', 'GET /api/words/:id'],
    });
  });
  app.use(createRouter(wordService, Date.now()));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
