# meal_backend: карта проекта

Этот репозиторий содержит только backend Meal Planner: NestJS/Fastify API, PostgreSQL/Kysely, workers и deployment. Пользовательский интерфейс (`meal_frontend`) и админка (`meal_admin`) — отдельные проекты.

## Структура

- `src/app/` — composition root и запуск.
- `src/contexts/` — capability-модули и границы областей.
- `src/modules/` — HTTP-контроллеры, сервисы, контракты и доменная логика.
- `src/infrastructure/` — база данных и внешние адаптеры.
- `src/shared/` — общие config, HTTP и технические примитивы.
- `database/` — миграции, grants, reference data и schema manifest.
- `contracts/` — сгенерированные OpenAPI и HTTP cases.
- `test/` — unit, composition, contract и integration tests.
- `scripts/`, `deploy/`, `resources/` — служебные команды, production runtime и версионируемые ресурсы.
- `docs/` — тематическая документация; не читай её целиком.

## Маршруты чтения

Начни с `README.md`, затем открой только относящиеся к задаче файлы:

- продуктовые правила — `docs/MEAL_PLANNER_MASTER_v3.md` и целевая страница `docs/product/`;
- HTTP-контракт — целевой модуль, `contracts/openapi.json` и его тест;
- границы модулей — `src/contexts/`, `docs/architecture/`, `scripts/check-architecture.mjs`;
- база данных — `database/`, `docs/DATABASE_TESTING.md`, `docs/transfer-migrations.md`;
- локальный запуск — `docs/LOCAL_DEVELOPMENT.md`; первый admin — `docs/FIRST_ADMIN.md`;
- полный автономный деплой всех компонентов — `DEPLOY.md`;
- production и эксплуатационные детали — `docs/DEPLOYMENT.md`, `docs/operational-maintenance.md`, `docs/observability-runbook.md`, `docs/backup-recovery.md`;
- медиа/OCR — `docs/MEDIA_STORAGE.md`, `docs/OCR_PREVIEW.md`, `resources/ocr/README.md`;
- email/push — `docs/ACCOUNT_MAIL_RUNBOOK.md`, `docs/WEB_PUSH.md`;
- AI — `docs/product/ai.md`, `docs/architecture/AI_INTERACTION_V1.md` и целевой AI ADR;
- legal — `docs/legal/README.md`;
- ручная приёмка — только нужный раздел `docs/TESTs.md`.

Команды и проверки бери из `README.md` и `package.json`. При изменении публичного API проверь потребителей в отдельных `meal_frontend` и `meal_admin`, не смешивая код и инструкции проектов.
