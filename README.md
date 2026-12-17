# WordFlow — English Vocabulary Learning Platform

Plataforma web para ampliar o vocabulário em inglês. Cada busca traz palavras novas geradas por IA (via BFF da disciplina), com significado e exemplo de uso. O estudante favorita as palavras que quer revisar, marca as que já domina e acompanha o próprio progresso.

Trabalho da disciplina **Front-end Engineering** — MBA em Engenharia de Software, FIAP.

| | |
| --- | --- |
| Website publicado | https://wordflow-web.onrender.com |
| API publicada | https://wordflow-api-bl1u.onrender.com |
| Repositório | https://github.com/OliveiraNadia/wordflow |

## Integrantes

| Nome | RM |
| ---- | -- |
| Nádia Regina de Oliveira Moretti | 373053 |
| Leticia Perdun | 374269 |

---

## Sumário

1. [Finalidade e problema resolvido](#finalidade-e-problema-resolvido)
2. [Funcionalidades](#funcionalidades)
3. [Tecnologias](#tecnologias)
4. [Arquitetura](#arquitetura)
5. [Estrutura de diretórios](#estrutura-de-diretórios)
6. [Como executar localmente](#como-executar-localmente)
7. [Variáveis de ambiente](#variáveis-de-ambiente)
8. [API — endpoints](#api)
9. [Integração com o BFF do professor](#integração-com-o-bff-do-professor)
10. [Testes](#testes)
11. [Deploy](#deploy)
12. [Lighthouse e Web Vitals](#lighthouse-e-web-vitals)

---

## Finalidade e problema resolvido

Quem estuda inglês costuma esbarrar em palavras soltas, sem contexto e sem um lugar para revisá-las depois. O WordFlow organiza esse ciclo: **descobrir** (palavras novas com exemplo real de uso), **selecionar** (favoritos) e **consolidar** (marcar como aprendida e ver o progresso).

**Objetivos**

- Consumir o BFF disponibilizado em aula e apresentar `word`, `description` e `useCase` de forma organizada.
- Oferecer uma experiência de estudo contínua, com dados persistidos no navegador.
- Disponibilizar uma API própria, publicada em cloud, que reaproveita o BFF e trata falhas de forma transparente.

**Público-alvo:** pessoas aprendendo inglês que querem praticar vocabulário de forma regular.

## Funcionalidades

| Área | O que faz |
| ---- | --------- |
| **Início (dashboard)** | Palavra do dia (fixa durante o dia), total de palavras disponíveis, favoritas, aprendidas com barra de progresso, acesso rápido ao vocabulário e últimas palavras adicionadas |
| **Vocabulário** | Cards com palavra, significado e exemplo; botão para ouvir a pronúncia (Web Speech API); busca de novos lotes; escolha da fonte (WordFlow API ou BFF da aula) |
| **Pesquisa** | Busca instantânea (com debounce) em palavra, significado e exemplo; filtros Todas / Para revisar / Favoritas / Aprendidas; estado refletido na URL (`?busca=&filtro=`) |
| **Favoritos** | Adicionar/remover em qualquer card; página exclusiva; persistência em `localStorage` |
| **Progresso** | Marcar/desmarcar como aprendida; percentual e contagem de palavras para revisar; persistência em `localStorage` |
| **Estados** | Skeleton loading, aviso de servidor "acordando" (cold start do Render), mensagens de erro com "Tentar novamente", estados vazios com ação, toasts de sucesso, banner de modo de contingência |
| **Acessibilidade** | Navegação por teclado, link "Pular para o conteúdo", foco visível, `aria-pressed` nos botões de alternância, `aria-live` para feedbacks, contraste AA, `prefers-reduced-motion` respeitado |
| **Responsividade** | Sidebar no desktop; barra de navegação inferior em tablet e smartphone; grade de 1 a 3 colunas |

<p align="center">
  <img src="docs/images/dashboard-desktop.png" alt="Dashboard do WordFlow no desktop" width="720"><br>
  <img src="docs/images/vocabulario-mobile.png" alt="Página de vocabulário no smartphone" width="260">
</p>

> As capturas acima foram feitas em ambiente local com o BFF inacessível, por isso exibem o banner de contingência e as palavras do conjunto local.

## Tecnologias

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, Lucide (ícones), fontes Literata e Instrument Sans auto-hospedadas (Fontsource).
**Backend:** Node.js 22, Express 5, TypeScript, Zod (validação), Helmet, CORS, express-rate-limit, dotenv.
**Qualidade:** ESLint (typescript-eslint, jsx-a11y, react-hooks), Prettier, Vitest, React Testing Library, Supertest, GitHub Actions.
**Cloud:** Render (site estático para o frontend e Web Service para a API).

## Arquitetura

```mermaid
flowchart LR
  U[Navegador<br/>React SPA] -- "GET /api/words" --> A[WordFlow API<br/>Express · Render]
  U -. "GET /ask (fonte alternativa)" .-> B[BFF da aula<br/>one1aojr-bff.onrender.com]
  A -- "GET /ask" --> B
  B -- "chat completions" --> O[(OpenAI)]
  A -. "contingência opcional<br/>(OPENAI_API_KEY no servidor)" .-> O
  U <--> L[(localStorage<br/>palavras · favoritos · aprendidas)]
```

**Frontend em camadas**

- `services/` — `http.ts` (fetch com timeout e erros tipados), `wordService.ts` (uma função por fonte).
- `utils/normalize.ts` — camada de normalização: valida o contrato `{word, description, useCase}`, gera `id`, mescla lotes sem duplicar.
- `contexts/` — `VocabularyContext` (estado do acervo, favoritos, aprendidas, carregamento) e `ToastContext`.
- `components/` e `pages/` — apresentação; páginas secundárias carregadas sob demanda (`React.lazy`).

**Backend em camadas**

```mermaid
flowchart TB
  R[routes] --> C[controllers<br/>validação Zod] --> S[WordService<br/>cache · TTL · contingência]
  S --> P1[BffProvider] & P2[OpenAIProvider opcional]
  S --> D[(seed local de contingência)]
  E[middlewares<br/>erro centralizado · 404] -.-> R
```

Decisões principais:

- **Acervo em memória com id estável.** O BFF devolve 5 palavras aleatórias por chamada e não tem `id`; a API acumula lotes e cria `id` a partir da palavra, o que viabiliza `GET /api/words/:id`.
- **Cache com TTL e coalescência de requisições.** O BFF limita 20 req/15 min por IP; a API só chama o BFF quando o cache expira ou com `refresh=true`, e requisições simultâneas compartilham a mesma chamada.
- **Contingência sem mascarar falhas.** Se o BFF falha: tenta OpenAI (se configurada) → usa o que já está em cache → usa o conjunto local. Em todos os casos a resposta traz `meta.degraded: true` e `meta.warning`, e o frontend mostra o aviso. Com `FALLBACK_MODE=none` a API responde 502.
- **Chave da OpenAI só no servidor.** O frontend nunca recebe credenciais.

## Estrutura de diretórios

```
wordflow/
├── backend/                  # WordFlow API
│   ├── src/
│   │   ├── config/env.ts     # validação das variáveis de ambiente (Zod)
│   │   ├── controllers/      # validação de entrada e resposta HTTP
│   │   ├── data/             # conjunto local de contingência
│   │   ├── middlewares/      # tratamento centralizado de erros e 404
│   │   ├── routes/
│   │   ├── services/         # BffProvider, OpenAIProvider, WordService
│   │   ├── types/
│   │   ├── utils/            # normalização, sanitização, AppError
│   │   ├── app.ts            # montagem do Express (injeção de dependências)
│   │   └── server.ts
│   └── tests/                # Supertest + Vitest
├── frontend/                 # SPA React
│   ├── public/
│   ├── src/
│   │   ├── components/  contexts/  hooks/  pages/
│   │   ├── services/  styles/  test/  types/  utils/
│   │   └── App.tsx · main.tsx
│   └── vercel.json           # alternativa: deploy do frontend na Vercel
├── docs/                     # API.md, imagens, relatórios Lighthouse
├── scripts/lighthouse.sh     # auditoria da URL publicada
├── render.yaml               # Blueprint do Render (API + site)
└── .github/workflows/ci.yml  # lint + testes + build
```

## Como executar localmente

**Pré-requisitos:** Node.js 20 ou superior (testado com 22) e npm.

```bash
git clone <url-do-repositorio> wordflow && cd wordflow

# 1) API
cd backend
cp .env.example .env
npm install
npm run dev            # http://localhost:3333

# 2) Frontend (outro terminal)
cd frontend
cp .env.example .env
npm install
npm run dev            # http://localhost:5173
```

Outros comandos (em cada pasta): `npm test`, `npm run lint`, `npm run build`, `npm run format`. No backend, `npm start` roda o build de produção; no frontend, `npm run preview`.

## Variáveis de ambiente

**backend/.env**

| Variável | Padrão | Descrição |
| -------- | ------ | --------- |
| `PORT` | `3333` | Porta HTTP (o Render define automaticamente) |
| `NODE_ENV` | `development` | `development`, `production` ou `test` |
| `ALLOWED_ORIGINS` | `*` | Origens liberadas no CORS, separadas por vírgula. Em produção, use a URL do frontend |
| `BFF_URL` | `https://one1aojr-bff.onrender.com/ask` | Endpoint do BFF da aula |
| `BFF_TIMEOUT_MS` | `60000` | Tempo limite por chamada ao BFF |
| `CACHE_TTL_MS` | `300000` | Tempo de reaproveitamento do lote |
| `OPENAI_API_KEY` | vazio | Opcional. Ativa a contingência direta com a OpenAI |
| `OPENAI_MODEL` | `gpt-4o-mini` | Modelo usado na contingência |
| `FALLBACK_MODE` | `seed` | `seed`, `cache` ou `none` (ver [Arquitetura](#arquitetura)) |

**frontend/.env**

| Variável | Descrição |
| -------- | --------- |
| `VITE_API_URL` | URL da WordFlow API, sem barra final. Se vazia, o app usa o BFF da aula diretamente |
| `VITE_BFF_URL` | URL do BFF da aula (padrão: `https://one1aojr-bff.onrender.com/ask`) |

Arquivos `.env` estão no `.gitignore`; apenas os `.env.example` são versionados.

## API

Documentação completa, com exemplos de requisição e resposta e códigos de erro: **[docs/API.md](docs/API.md)**.

| Método | Rota | Descrição |
| ------ | ---- | --------- |
| GET | `/health` | Status do serviço e da última comunicação com o BFF |
| GET | `/api/words` | Lista palavras. Query: `refresh`, `search` (1–50), `limit` (1–100) |
| GET | `/api/words/random` | Uma palavra aleatória do acervo |
| GET | `/api/words/:id` | Uma palavra pelo id (slug) |

```bash
curl "https://<api>/api/words?search=goal&limit=5"
```

## Integração com o BFF do professor

Antes de integrar, o contrato foi verificado no código-fonte do repositório [jaisonschmidt/fiap-bff](https://github.com/jaisonschmidt/fiap-bff) (branch `06-configure-actions`) e no endpoint publicado:

| Item | Resultado |
| ---- | --------- |
| Método | `GET /ask`, sem parâmetros e sem corpo |
| Resposta | `200` com array de 5 objetos `{ word, description, useCase }`; descrições em português, exemplos em inglês |
| Erros | `500 { error: "Erro ao consultar o OpenAI" }` quando a OpenAI falha; `429` acima de 20 requisições a cada 15 minutos por IP |
| CORS | `origin: *` — o navegador pode chamar o BFF diretamente |
| Hospedagem | Render (plano gratuito): a primeira chamada após inatividade pode levar cerca de 50 s |

Como o projeto consome o BFF:

1. **Diretamente pelo frontend** (fonte "BFF da aula" no seletor da página Vocabulário) — `frontend/src/services/wordService.ts → fetchFromBff`.
2. **Pela WordFlow API** (fonte padrão) — `backend/src/services/bffProvider.ts`, que acrescenta cache, ids, validação e contingência.

Em ambos os casos a resposta passa por uma camada de normalização que descarta itens fora do contrato. O frontend usa timeout de 75 s e mostra o aviso "O servidor está iniciando" após 6 s de espera.

## Testes

```bash
cd backend && npm test     # 18 testes — endpoints, validação, CORS, cache, contingência, normalização
cd frontend && npm test    # 20 testes — dashboard, cards, pesquisa, favoritos, aprendidas, erros, loading, serviços
```

Cobertura por requisito:

| Requisito | Onde |
| --------- | ---- |
| Renderização do dashboard | `frontend/src/App.test.tsx` › Dashboard |
| Exibição das palavras / estados de carregamento | › Vocabulário (skeleton → cards com word, description, useCase) |
| Pesquisa | › pesquisa entre as palavras carregadas e mostra estado vazio |
| Favoritos e aprendidas (com `localStorage`) | › Favoritos e aprendidas |
| Tratamento de erros | › mostra erro com opção de tentar novamente; `wordService.test.ts` (429, rede, contrato inválido) |
| Consumo da API | `frontend/src/services/wordService.test.ts` |
| Endpoints da API | `backend/tests/api.test.ts` |

Os testes de API usam um `fetch` injetado; nenhum teste depende da disponibilidade do BFF real.

## Deploy

### Render (API + site)

O arquivo `render.yaml` define os dois serviços, então um único Blueprint publica tudo:

| Serviço | Tipo | Pasta | URL esperada |
|---|---|---|---|
| `wordflow-api` | Web Service (Node) | `backend` | `https://wordflow-api-bl1u.onrender.com` |
| `wordflow-web` | Static Site | `frontend` | `https://wordflow-web.onrender.com` |

1. No Render: **New › Blueprint** e selecione este repositório.
2. O Render pede os valores marcados como `sync: false`: deixe `ALLOWED_ORIGINS` em branco por enquanto (aceita qualquer origem) e, se quiser, preencha `OPENAI_API_KEY`.
3. Clique em **Apply** e aguarde os dois deploys.
4. Confira as URLs geradas. Se o Render atribuir outro endereço à API, ajuste `VITE_API_URL` no serviço `wordflow-web` e faça **Manual Deploy** (a variável é usada no build).
5. No `wordflow-api`, defina `ALLOWED_ORIGINS` com a URL final do site (ex.: `https://wordflow-web.onrender.com`).
6. Valide: `curl https://<api>.onrender.com/health`, `curl https://<api>.onrender.com/api/words` e, no site, buscar palavras, favoritar, recarregar a página (os dados devem persistir) e trocar a fonte para "BFF da aula".

A cada push na `main`, o Render publica os dois serviços novamente.

## Lighthouse e Web Vitals

### Resultados na URL publicada

Executada com Lighthouse 13 em https://wordflow-web.onrender.com em 17/12/2026 (`./scripts/lighthouse.sh https://wordflow-web.onrender.com`).

| Categoria / métrica | Mobile | Desktop | Faixa "bom" |
| ------------------- | ------ | ------- | ----------- |
| Performance | 100 | 100 | ≥ 90 |
| Accessibility | 100 | 100 | ≥ 90 |
| Best Practices | 100 | 100 | ≥ 90 |
| SEO | 100 | 100 | ≥ 90 |
| LCP | 1,2 s | 0,3 s | ≤ 2,5 s |
| CLS | 0,017 | 0,001 | ≤ 0,1 |
| TBT | 0 ms | 0 ms | ≤ 200 ms |
| FCP | 1,2 s | 0,3 s | ≤ 1,8 s |
| Speed Index | 1,9 s | 0,4 s | ≤ 3,4 s |

Relatórios completos: [mobile](docs/lighthouse/producao/mobile.report.html) · [desktop](docs/lighthouse/producao/desktop.report.html)

<img src="docs/lighthouse/producao/mobile.png" alt="Relatório Lighthouse mobile (URL publicada)" width="640">

### Medição de referência (build de produção servido localmente)

Executada com Lighthouse 13 sobre `vite preview` em 17/12/2026, durante o desenvolvimento, para encontrar e corrigir problemas antes do deploy. **Não substitui a medição na URL publicada.**

| Categoria / métrica | Mobile | Desktop | Faixa "bom" |
| ------------------- | ------ | ------- | ----------- |
| Performance | 100 | 100 | ≥ 90 |
| Accessibility | 100 | 100 | ≥ 90 |
| Best Practices | 100 | 100 | ≥ 90 |
| SEO | 100 | 100 | ≥ 90 |
| LCP | 0,8 s | 0,2 s | ≤ 2,5 s |
| CLS | 0,018 | 0,02 | ≤ 0,1 |
| TBT | 60 ms | 0 ms | ≤ 200 ms |
| FCP | 0,8 s | 0,2 s | ≤ 1,8 s |
| Speed Index | 0,8 s | 0,2 s | ≤ 3,4 s |

Relatórios completos: [mobile](docs/lighthouse/local/mobile.html) · [desktop](docs/lighthouse/local/desktop.html)

<img src="docs/lighthouse/local/mobile.png" alt="Relatório Lighthouse mobile (medição local)" width="640">

**Correções feitas a partir da primeira medição** (Performance 87, Accessibility 93, SEO 91, CLS 0,261):

- Avisos de conexão movidos para baixo do destaque e altura mínima reservada para a palavra do dia → CLS de 0,261 para 0,018.
- Estrutura do resumo corrigida (`<dl>` só com pares `dt`/`dd`) → Accessibility 100.
- `robots.txt` adicionado → SEO 100.
- Páginas secundárias carregadas sob demanda com `React.lazy`.

### O que cada métrica significa

| Métrica | O que mede | Impacto para o usuário |
| ------- | ---------- | ---------------------- |
| **LCP** — Largest Contentful Paint | Tempo até o maior elemento visível (aqui, a palavra do dia ou o título) ser renderizado | Indica quando a página "parece carregada". LCP alto passa sensação de lentidão |
| **INP** — Interaction to Next Paint | Tempo entre uma interação (clique, toque, tecla) e a próxima atualização da tela, considerando as interações da visita | Mede se o app responde rápido ao favoritar, pesquisar ou navegar. Bom: ≤ 200 ms |
| **CLS** — Cumulative Layout Shift | Soma dos deslocamentos inesperados de layout | Evita que botões "fujam" do dedo ou do cursor enquanto o conteúdo chega |
| **FCP** — First Contentful Paint | Tempo até o primeiro texto ou imagem aparecer | Primeiro sinal de que algo está acontecendo |
| **TBT** — Total Blocking Time | Tempo em que a thread principal ficou bloqueada entre FCP e a página ficar interativa | Em laboratório, é o melhor indicador do INP: TBT alto significa cliques ignorados |
| **Speed Index** | Velocidade com que o conteúdo visível é preenchido | Percepção geral de rapidez do carregamento |

**Sobre o INP:** o Lighthouse no modo padrão (navegação) não registra INP, porque depende de interações reais. Por isso a tabela usa o **TBT** como métrica de laboratório correspondente. Para medir INP: no Chrome DevTools › Lighthouse, modo **Timespan**, interaja com a página (favoritar, pesquisar) e encerre a gravação; ou consulte o painel *Performance* do DevTools, que mostra o INP das interações em tempo real.

## Licença

MIT. Projeto acadêmico.
