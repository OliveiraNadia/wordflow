# WordFlow API — referência dos endpoints

Base URL local: `http://localhost:3333` · Produção: `<URL da API publicada no Render>`

Todas as respostas são JSON. Erros seguem sempre o formato:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Parâmetros inválidos.", "details": [] } }
```

| Código HTTP | `error.code`       | Quando acontece                                           |
| ----------- | ------------------ | --------------------------------------------------------- |
| 400         | `VALIDATION_ERROR` | Query string ou parâmetro de rota inválido                |
| 404         | `WORD_NOT_FOUND`   | Id não existe no acervo em memória                        |
| 404         | `NOT_FOUND`        | Rota inexistente                                          |
| 429         | `RATE_LIMITED`     | Mais de 60 requisições por minuto por IP                  |
| 502         | `UPSTREAM_ERROR`   | BFF/OpenAI indisponíveis e `FALLBACK_MODE=none`           |
| 500         | `INTERNAL_ERROR`   | Erro inesperado                                           |

## Objeto `Word`

| Campo         | Tipo                            | Descrição                                            |
| ------------- | ------------------------------- | ---------------------------------------------------- |
| `id`          | string (slug)                   | Derivado da palavra: `"Take off"` → `"take-off"`     |
| `word`        | string                          | Palavra em inglês                                    |
| `description` | string                          | Explicação (em português, como devolvida pelo BFF)  |
| `useCase`     | string                          | Exemplo de uso em inglês                             |
| `source`      | `"bff"` \| `"openai"` \| `"seed"` | De onde a palavra veio                               |
| `fetchedAt`   | string (ISO 8601)               | Quando foi obtida                                    |

## Objeto `meta`

| Campo         | Descrição                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------------- |
| `source`      | `bff`, `openai`, `seed` ou `cache` (reaproveitou palavras já obtidas)                           |
| `degraded`    | `true` quando a resposta veio de contingência. **Nunca** fica `false` se o BFF falhou.          |
| `warning`     | Motivo da contingência (ex.: `BFF respondeu com status 500`)                                     |
| `total`       | Total de palavras após filtro; `returned` é o total após `limit`                                |

---

## `GET /health`

```bash
curl http://localhost:3333/health
```

```json
{
  "status": "ok",
  "uptimeSeconds": 42,
  "wordsInMemory": 10,
  "upstream": { "lastSuccessAt": "2026-12-17T21:40:00.000Z", "lastError": null }
}
```

## `GET /api/words`

Lista o acervo. Na primeira chamada (ou após o TTL do cache) busca um lote novo no BFF.

| Query     | Tipo                 | Regra                        |
| --------- | -------------------- | ---------------------------- |
| `refresh` | `true` / `false`     | Força nova chamada ao BFF    |
| `search`  | string               | 1–50 caracteres; busca em `word`, `description` e `useCase` |
| `limit`   | inteiro              | 1–100                        |

Parâmetros desconhecidos são rejeitados (400).

```bash
curl "http://localhost:3333/api/words?refresh=true&limit=2"
```

```json
{
  "data": [
    {
      "id": "achieve",
      "word": "achieve",
      "description": "Alcançar ou realizar algo por meio de esforço.",
      "useCase": "She worked hard to achieve her goals.",
      "source": "bff",
      "fetchedAt": "2026-12-17T21:40:00.000Z"
    }
  ],
  "meta": { "total": 5, "returned": 2, "source": "bff", "degraded": false, "generatedAt": "2026-12-17T21:40:00.000Z" }
}
```

Resposta em contingência (BFF fora do ar, nada em cache, `FALLBACK_MODE=seed`):

```json
{
  "data": [{ "id": "eager", "word": "eager", "description": "Ansioso, animado; com forte desejo de fazer algo.", "useCase": "She was eager to start her new job.", "source": "seed", "fetchedAt": "..." }],
  "meta": {
    "total": 8, "returned": 8, "source": "seed", "degraded": true,
    "warning": "Serviço de IA indisponível (bff: BFF respondeu com status 500). Exibindo conjunto local de contingência.",
    "generatedAt": "..."
  }
}
```

## `GET /api/words/random`

```bash
curl http://localhost:3333/api/words/random
```

```json
{ "data": { "id": "borrow", "word": "borrow", "description": "...", "useCase": "...", "source": "bff", "fetchedAt": "..." },
  "meta": { "source": "cache", "degraded": false, "generatedAt": "..." } }
```

## `GET /api/words/:id`

`id` deve ser um slug (`^[a-z0-9]+(-[a-z0-9]+)*$`).

```bash
curl http://localhost:3333/api/words/achieve     # 200
curl http://localhost:3333/api/words/zebra       # 404 WORD_NOT_FOUND
curl http://localhost:3333/api/words/Not%20Valid # 400 VALIDATION_ERROR
```
