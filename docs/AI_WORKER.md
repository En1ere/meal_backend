# AI worker: текущий статус

AI временно отключён. Маршруты `AiController` и `/api/v1/ai/v2/*` возвращают `503` с кодом `AI_TEMPORARILY_DISABLED`. `/api/v1/ai/appeals/*` и `/api/v1/admin/*` — отдельные границы и этой заглушкой не меняются.

## Проверка отключения

- `AI_WORKER_ENABLED=false`;
- `AI_BACKGROUND_EXECUTION_ENABLED=false`;
- `AI_RECONCILIATION_ENABLED=false`;
- `AI_V2_CULINARY_PUBLIC_ENABLED=false`;
- AI worker container отсутствует;
- HTTP-запрос не создаёт operation, не резервирует квоту и не вызывает provider.

## Повторное включение

Не снимай заглушку отдельным коммитом без одновременной проверки:

1. provider config, secret-file boundary, budget/stop-loss и egress allowlist;
2. migrations, grants, worker lease/reconciliation и unknown outcome;
3. consent, tariff/capability, quota и safety gates;
4. OpenAPI, frontend-потребителей и admin control plane;
5. unit/contract/integration tests, offline eval, activation smoke и emergency disable.

Архитектурные детали: `docs/architecture/AI_INTERACTION_V1.md`, `docs/architecture/ADR-090-ai-task-entitlement-and-model-baseline.md` и `docs/product/ai.md`. Формат evidence и promotion thresholds: `docs/AI_EVALUATION.md`.
