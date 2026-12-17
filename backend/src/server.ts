import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

const env = loadEnv();
const app = createApp({ env });

const server = app.listen(env.PORT, () => {
  console.log(`WordFlow API ouvindo na porta ${env.PORT} (${env.NODE_ENV})`);
  console.log(
    `Fonte principal: ${env.BFF_URL} | contingência: ${env.FALLBACK_MODE}` +
      (env.OPENAI_API_KEY ? ' + OpenAI' : ''),
  );
});

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
