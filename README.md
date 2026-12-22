# Meal Planner backend

NestJS/Fastify API с PostgreSQL/Kysely, OpenAPI, серверными сессиями, пользовательским и staff MFA, фоновыми операциями и fail-closed внешними адаптерами. Текущая версия берётся из `package.json`.

Единый автономный runbook развёртывания backend, PostgreSQL, frontend и admin находится в [`DEPLOY.md`](DEPLOY.md).

> AI временно отключён: пользовательские AI/appeals и административные AI/Free AI маршруты отвечают `503 AI_TEMPORARILY_DISABLED` после своей auth boundary, без вызова сервисов и provider. Проверка и возврат функции описаны в [`docs/AI_WORKER.md`](docs/AI_WORKER.md).

## Запуск и проверки

Пошаговый запуск всего проекта для человека без знания внутренней архитектуры: [`docs/LOCAL_DEVELOPMENT.md`](docs/LOCAL_DEVELOPMENT.md). Создание первого администратора: [`docs/FIRST_ADMIN.md`](docs/FIRST_ADMIN.md).

```powershell
npm install
npm run build
npm run start
npm run check
npm run openapi
```

Миграции сначала планируются командой `npm run db:plan`; применение `npm run db:migrate` требует явно выбранного окружения, backup и отдельного разрешения. Порядок переноса — `docs/transfer-migrations.md`, backup/restore — `docs/backup-recovery.md`.

## Инварианты

- API возвращает безопасные ошибки без секретов и внутренних stack traces.
- Роли, grants, scope, тариф и consent проверяются на сервере непосредственно перед эффектом.
- Команды с повтором используют стабильный idempotency key; unknown outcome требует readback/reconciliation.
- Административное решение по удалению аккаунта принимает обязательный UUID `idempotencyKey`: точный повтор возвращает прежнюю проекцию без второго review/audit, а повтор ключа с другим payload отвечает `409`.
- Объединение каталожных карточек повторно блокирует и сверяет обе версии внутри effect-транзакции; решение `not-duplicate` связано с точной парой версий и перестаёт блокировать сравнение только после изменения карточки.
- Платёжный provider, AI, email/push, storage и scanner не заменяются фиктивным успехом.
- Вложения и OCR ограничены размером/типом, проходят безопасную обработку и ручное подтверждение; provenance runtime — `resources/ocr/README.md`, production boundary и disable procedure — `docs/OCR_PREVIEW.md`.
- Телеметрия не содержит токены, содержимое документов и чувствительные payloads; правила — `docs/telemetry.md`.
- Worker topology и maintenance-команды описаны в `docs/operational-maintenance.md`.
- Admin-only observability snapshot и host collector описаны в `docs/observability-runbook.md`; приложение не получает Docker socket.
- Encrypted media checkpoint 6A описан в `docs/MEDIA_STORAGE.md`: локальный S3-compatible provider может работать отдельно от пользовательского API, а файлы не публикуются без scanner/manual-review gate.
- Versioned admin acceptance checklist хранит текущий результат, CAS/idempotency и append-only history для 83 кейсов. Backend/database-кейсы пересобираются из локальных manual test-документов, а admin/frontend-кейсы хранятся как версионированные снимки в `resources/acceptance-test-catalog.json`; проверки backend не читают соседние репозитории.

Полная ручная и API-приёмка находится в `docs/TESTs.md`. Развёрнутый тестовый production-стенд, адреса, сервисы и эксплуатационные команды описаны в `docs/DEPLOYMENT.md`. Юридический пакет — `docs/legal/`; он остаётся `draft_blocked` до заполнения реальных данных и утверждения.

Production container contract находится в `Dockerfile`, `deploy/compose.production.yml` и opt-in overlay-файлах. Общие `deploy/*.sh` владеют first-cutover restore, backup, component-isolated rollout, проверкой и application-only rollback; они не монтируют старый PostgreSQL data directory и не выполняют автоматический rollback данных. `MEDIA_STORAGE_INFRA_ENABLED` поднимает только private storage, а независимый `MEDIA_STORAGE_ENABLED` остаётся выключенным до следующего согласованного checkpoint.

## Самостоятельный репозиторий

Node.js 24 (см. `.node-version`), npm 11. Установите зависимости `npm ci`, скопируйте `.env.example` в `.env`, задайте независимые `SECURITY_KEY` и `MFA_ENCRYPTION_KEY` (по 32 случайных байта base64) и `DATABASE_URL` локальной роли `meal_app`. На тестовом VPS используется отдельная login-role `meal_runtime`, а URI передаёт PostgreSQL option `-c role=meal_app`: поэтому `session_user=meal_runtime`, `current_user=meal_app` и readiness проверяет именно ограниченную effective-role. Точная проверка цепочки описана в `docs/DEPLOYMENT.md`. Для Docker secrets вместо трёх прямых значений разрешены абсолютные `DATABASE_URL_FILE`, `SECURITY_KEY_FILE` и `MFA_ENCRYPTION_KEY_FILE`; direct и `_FILE` формы одной переменной взаимоисключающие. Затем `npm run build` и `npm start`. API: `http://127.0.0.1:3001/api/v1`, liveness: `/health/live`, readiness: `/health/ready`. Без БД процесс запускается, readiness возвращает 503.

Клиент живёт в независимом `meal_frontend`, админка — в независимом `meal_admin`; оба приложения обращаются через свой `/api` proxy к `BACKEND_ORIGIN=http://127.0.0.1:3001`. По умолчанию разрешены origins `http://localhost:3000` и `http://localhost:3002`. Миграции и seed при старте API не выполняются. После чистых миграций владелец явно применяет `database/reference-data.sql`: только 7 единиц измерения и 3 тарифных продукта, без аккаунтов и подписок. Платежи, почта, AI и прочие внешние провайдеры остаются fail closed.

`npm run legal:readiness -- --evidence <file> --release <file>` принимает отдельный JSON с версиями `root`, `front`, `admin` проверяемых frontend/admin releases, поскольку соседний репозиторий не является локальной зависимостью backend. Версии backend/OpenAPI читаются локально. Без доказательств юридический выпуск остаётся заблокированным.

Изолированный PostgreSQL acceptance: `npm run test:postgres:isolated -- -PgBin <PostgreSQL18-bin> -Iterations 1`. По умолчанию временная БД и отчёты размещаются только в `D:\AITemp\meal-backend-postgres-acceptance`; разрешённый рабочий каталог можно явно передать через `-PrivateRoot <dedicated-path>`. Тест не подключается к серверной БД и удаляет только собственный runtime внутри выбранного каталога.

## Три независимых приложения

| Репозиторий     | Локальный адрес         | Назначение                                |
| --------------- | ----------------------- | ----------------------------------------- |
| `meal_backend`  | `http://127.0.0.1:3001` | NestJS API и подключение PostgreSQL       |
| `meal_frontend` | `http://localhost:3000` | Next.js клиент с собственным `/api` proxy |
| `meal_admin`    | `http://localhost:3002` | Vite админка с собственным `/api` proxy   |

В backend задаются `FRONTEND_ORIGIN=http://localhost:3000` и `ADMIN_FRONTEND_ORIGIN=http://localhost:3002`. В каждом frontend отдельно задаётся `BACKEND_ORIGIN=http://127.0.0.1:3001`; для админки включается `VITE_API_MODE=real`. Origins должны совпадать с адресами браузера, включая имя host и порт. HTTP-контракты не меняются при выделении админки; перенос cookies/CSRF между клиентом и admin namespace не допускается.

Для локальной работы с существующей тестовой БД сначала откройте отдельный SSH tunnel `ssh -N -L 15432:127.0.0.1:5432 alex@91.201.42.153`. Затем в backend выполните `npm ci`, `npm run build`, `npm start` с локальным ignored `.env` и проверьте `/health/ready` (200 означает готовность БД). Клиент и админку запускайте независимо по их README. Остановка туннеля делает БД недоступной локальному API; повторное применение миграций или reference data для обычного запуска не нужно. База не публикует порт в интернет.
