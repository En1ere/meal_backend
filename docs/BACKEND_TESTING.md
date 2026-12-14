# Ручная приёмка Backend/API Meal Planner

Это последовательная программа production-like приёмки backend. Полная машинная карта операций находится в `contracts/openapi.json`, а историческая матрица покрытия — в `docs/TESTs.md`. Каждый endpoint должен быть сопоставлен с OpenAPI operation, реализацией, моделью БД, позитивным сценарием, набором отказов и хотя бы одним readback.

## Admin observability

1. Без admin cookie, с user/staff/moderator cookie и с отозванной admin-session `GET /api/v1/admin/observability` обязан вернуть 401/403 без данных. Сразу после revoke role/TOTP/session повторить запрос: live transactional recheck должен отказать.
2. Активный admin с MFA получает строгий envelope, `Cache-Control: no-store` и ровно host/database/queue/10 workers/8 providers. После успеха существует один audit event `admin.observability.read`; секреты, IDs, raw errors, paths и provider payloads отсутствуют.
3. Остановить collector: до 150 секунд host остаётся `fresh`, затем `stale`. Удалённый snapshot даёт `missing`; выключенные env — `disabled`; symlink, non-root/group-writable, >64 KiB, future timestamp/mtime, extra keys или дубликаты дают только safe `invalid`/`clock_skew`.
4. Для нового provider/worker без telemetry ожидается `no_samples`, а не green. Искусственно устаревший sample даёт `stale`; очередь и pool остаются bounded aggregates без job/session identifiers.
5. Проверить `deploy/verify.sh`: Docker socket отсутствует во всех пяти containers; observability directory смонтирован read-only только backend; snapshot является bounded regular file. Linux-host отдельно проверяет hardened systemd unit/timer и atomic update во время повторных чтений.

### Admin acceptance checklist

1. `GET /api/v1/admin/acceptance-tests` без admin cookie, с user/moderator/staff cookie, отозванной admin-session, отозванной ролью или TOTP возвращает `401/403`. Успешный ответ имеет `Cache-Control: no-store`, четыре группы и ровно 83 versioned case; чтение не создаёт run, result или audit row.
2. Первый `PUT /api/v1/admin/acceptance-tests/{caseId}` атомарно создаёт run текущей версии каталога и один result/event/audit. Повтор с тем же idempotency key и payload возвращает тот же response без второго эффекта; тот же key с другим payload возвращает `409`.
3. Два администратора сохраняют один `expectedVersion`: выигрывает один, второй получает `409 ACCEPTANCE_RESULT_CHANGED`, перечитывает workspace и не теряет свой локальный комментарий. Комментарий длиннее 1000 символов и неизвестный case ID отклоняются до mutation.
4. `POST .../{caseId}/reset` переводит проверенный кейс в `not_tested`, сохраняет текущий комментарий и immutable event history. Reset для ещё не проверенного кейса возвращает `409` и ничего не создаёт.
5. Изменение исходного раздела меняет checksum и `catalogVersion`: новый run начинается с нулевого progress, старый run/events остаются в БД. Runtime и CI валидируют committed catalog без соседних репозиториев; maintainer generator читает четыре manual-документа только при явном обновлении каталога.

## 1. Входные условия

- PostgreSQL прошёл `docs/DATABASE_TESTING.md`.
- Backend собран production-командой; `npm run check`, `npm run openapi`, live PostgreSQL acceptance и dependency audit зелёные.
- Runtime использует отдельную роль с минимальными правами.
- Настроены разрешённые HTTPS origins; неизвестный Origin запрещён.
- Для внешних providers известен режим: подключённый sandbox либо явный fail-closed.
- У каждого запуска уникальные логины, UUID, idempotency keys и маркировка тестовых данных.

Для каждого теста фиксируйте method/path, роль/план, HTTP-код, безопасное тело, `requestId`, idempotency key, изменения БД и audit/readback.

## 2. Общий HTTP-контракт

Для каждой операции из OpenAPI проверить:

1. Валидный запрос возвращает описанный status/envelope.
2. Отсутствующее обязательное поле, лишнее поле, неверный enum/UUID/дата/размер возвращают согласованный 4xx до mutation.
3. Неверный content type, malformed JSON и превышение body limit различаются.
4. Неизвестный маршрут/метод не маскируется generic handler.
5. Response проходит сгенерированную схему и не содержит незадокументированных private-полей.
6. Cursor связан с route, page size, tenant/session и не принимается в другом контексте.
7. Ошибка содержит безопасный code/message/requestId, но не stack, SQL, secret, provider payload или персональные данные.

## 3. Security middleware

- CSRF обязателен для state-changing cookie-auth запросов и проверяется до БД mutation.
- Same-origin/Origin/Sec-Fetch-Site защищают browser-контур.
- Cookie имеют HttpOnly/Secure/SameSite/Path/expiry согласно контексту.
- Admin, moderator и user sessions не взаимозаменяемы.
- Rate limits разделены по чувствительным действиям и переживают новый экземпляр API при production storage.
- Helmet/security headers присутствуют; CORS не отражает произвольный origin.
- В логах и telemetry нет паролей, TOTP secrets, recovery codes, cookies, CSRF, provider tokens и полных payload.

## 4. Регистрация, вход, MFA и сессии

### Регистрация/вход

1. Зарегистрируйте пользователя с нормализуемым логином/email.
2. Повтор с другой раскладкой регистра/пробелами не создаёт дубль.
3. Неверные логин и пароль дают нейтральный ответ без enumeration.
4. Проверьте absolute/session expiry, logout и revoke other sessions.

### MFA

- Enrollment выдаёт случайный secret, принимает только допустимое временное окно и создаёт десять одноразовых recovery codes.
- Один challenge завершается ровно один раз; истёкший/заменённый challenge запрещён.
- Пять неверных попыток сохраняются конкурентно и применяют политику блокировки.
- Recovery-код не может сам создать factor и повторно не принимается.

### Staff/admin

- Обычный пользователь не получает staff/admin контекст.
- Moderator имеет только выданные permission.
- Admin critical window требует MFA, привязан к сессии, ограничен 30 минутами и абсолютным expiry.
- Последнего администратора нельзя отозвать/заблокировать до mutation.

## 5. Профиль, настройки и lifecycle аккаунта

- Профиль читает/меняет только разрешённые поля с optimistic version.
- Смена логина/email обрабатывает уникальность и повторную верификацию.
- Notification/privacy/security settings сохраняются атомарно.
- Export request имеет реальный lifecycle и не выдаёт URL без storage/provider result.
- Account deletion проходит request → review/blockers → ready export → finalization; `export_not_ready` хранится и аудируется.
- Повтор finalization идемпотентен; параллельный stale review получает 412/409.

## 6. Семья и приглашения

1. Создайте семью, пригласите пользователя и примите invitation.
2. Проверьте два параллельных accept: один участник, один эффект.
3. Добавьте family member без аккаунта, измените его допустимые данные.
4. Проверьте роли owner/member, передачу владения и выход.
5. Запретите доступ пользователю другой семьи ко всем ID.

Ожидается: семья всегда имеет допустимого owner; Plus/Pro покрытие вычисляется актуально; смена владельца, ban или deletion не теряют данные и не повышают права.

## 7. Каталог, аллергены, единицы и импорт

- Списки/поиск/фильтры используют cursor pagination и стабильную сортировку.
- Product, variant, category, attribute, density и unit conversion проходят строгую схему.
- Конверсия несовместимых единиц отклоняется; округление соответствует продуктовым правилам.
- Allergen mapping хранит тип, статус, источник и optimistic version.
- Merge duplicate требует полного preview/critical confirmation, сохраняет variants, source IDs и историю.
- Повтор merge идемпотентен; изменившаяся composition блокирует устаревший preview.
- Media/import без scanner/storage остаётся fail-closed; не создаётся доверенный asset до проверки.

### OCR preview

1. Отправьте одно, затем три фото RU+EN этикетки/receipt. Ожидается: строгий preview с `requiresReview: true`, нет DB/media/domain mutation.
2. Повторите с blur, rotation/EXIF, JPEG/PNG/WebP, пустым, corrupt, animated, >10 MiB и >12 MP файлом. Ожидается: bounded 400/413/415/422; нет частичного результа.
3. Запустите два параллельных scan и timeout. Ожидается: один job, второй получает stable busy/unavailable, worker завершается и следующий запрос работает.
4. Убейте sidecar и выполните отдельный cgroup OOM drill. Ожидается: перезапуск только `ocr-preview`; backend/PostgreSQL healthy, ручной ввод доступен.

## 8. Запасы и партии

1. Создайте партии в разных местах хранения, включая expiry.
2. Выполните receipt, consumption, correction, transfer и archive.
3. Проверьте частичное списание, ноль, превышение остатка и параллельное списание.
4. Перечитайте ledger и итоговый balance после каждого шага.

Ожидается: отрицательный остаток невозможен, движения append-only/аудируемы, повтор команды не удваивает эффект, чужая семья не видит партию.

## 9. Рецепты, revisions, готовка и заготовки

### Рецепт

- Создание проверяет минимальные поля, ингредиенты, шаги, порции и автора.
- Draft/private видит только допустимый контекст.
- Submit создаёт pending revision, не заменяя публичную.
- Approve атомарно переключает public revision; reject сохраняет предыдущую.
- Edit после публикации создаёт новую revision; stale update получает conflict.

### Готовка

- Start/resume/finish/abandon имеют корректный state machine.
- Таймер шага не позволяет недопустимые переходы и сохраняет readback.
- Portion/count/time statistics не удваиваются при retry.
- Остатки/заготовки и QR ссылаются на существующие сущности и корректно истекают.

## 10. Планирование и покупки

- План на неделю изолирован семьёй; права owner/member соблюдаются.
- Параллельное редактирование дня/приёма пищи возвращает конфликт или объединяет только согласованные поля.
- Shopping list генерируется из актуального плана, учитывает запасы и не создаёт дублей при retry.
- Item toggle/quantity/note readback устойчив к reload.
- Receipt import/OCR без provider/scanner fail-closed; подтверждение создаёт движения/цены ровно один раз.
- Деньги хранятся и возвращаются в minor units без float-ошибки.

## 11. Дневник питания, ограничения и аналитика

- Diary entry привязан к пользователю/дате/meal и корректной portion assignment.
- Archive исключает запись из активной аналитики только после успешной команды.
- Nutrition analytics учитывает диапазон, timezone, empty-state и большие значения.
- Аллергии/ограничения/оборудование влияют на подбор, но не раскрываются другому пользователю.
- Параллельная запись/архивация не приводит к двойному учёту.

## 12. AI

Проверить Free, Plus, Pro и former-Pro.

- Effective plan определяет доступный bucket/модель/лимит.
- Reservation → provider call → commit/release квоты атомарны.
- Timeout/ошибка provider освобождает reservation либо переводит её в явное recoverable состояние.
- Повтор результата не списывает квоту дважды.
- Prompt/context ограничен, очищен от лишних private-данных и проходит policy.
- Safety refusal не маскируется как success.
- Внешний AI provider без конфигурации fail-closed.
- Retention до 30 дней ничего не очищает; на границе срока удаляет только prompt/context/messages/result и ставит `content_purged_at`.
- Действующий `legal_hold` оставляет всё AI-содержимое без изменений; после снятия hold следующий запуск очищает его ровно один раз.
- Task с хотя бы одной неистёкшей operation не очищается; archive не продлевает TTL.
- После purge новая continuation блокируется, canonical readback сохраняет lifecycle/financial/cost/token evidence и возвращает `result=null`.
- Два параллельных retention worker используют lease + `SKIP LOCKED`, обрабатывают не более 100 задач и не создают частичный purge.
- Повторный запуск даёт нулевые изменения; provider identifiers, ledger, safety/audit evidence и агрегаты стоимости сохраняются.

## 13. Подписки, квоты и платежи

- Free/Plus/Pro entitlements совпадают с продуктовой матрицей.
- Gift нельзя наложить на активный оплаченный период вопреки правилам.
- Revoke gift сохраняет paid period; freeze сдвигает expiry только на duration.
- Family coverage обновляется после grant/revoke/ban/owner transfer.
- Payment order/attempt/webhook имеют подпись, replay protection и idempotency.
- Неизвестный или неверно подписанный webhook не меняет ledger/subscription.
- Refund без реального provider result не меняет деньги и статус.

## 14. Сообщество, подписки на авторов и достижения

- Public feed показывает только approved/public revision.
- Bookmark/follow/comment/reaction/helpful idempotent и изолированы пользователем.
- Жалоба создаётся один раз на target/revision и попадает в moderation queue.
- Достижение начисляется по server-side condition; secret скрывает условие до получения.
- Reputation scale и achievement catalog меняются только опубликованным content release.
- Антифрод/санкция не удаляют исторический факт без audit.

## 15. Модерация

1. Frontend отправляет новую revision.
2. Moderator/admin получает точную pending revision.
3. Approve, reject, hide и unpublish проверяются на отдельных фикстурах.
4. Причина обязательна, где это предусмотрено.
5. Конфликт двух решений имеет одного победителя.
6. Неизвестный исход повторяется тем же command key и даёт один audit/effect.

## 16. Чат, семейные заметки и поддержка

- Chat message, reply, reaction, mention, draft и pagination не смешивают семьи.
- Удаление разрешено только контрактом и не уничтожает audit/history неожиданно.
- Family note поддерживает версии, совместное редактирование, conflict и readback.
- Support ticket: create, assign, private note, public reply, close/reopen.
- Private note никогда не возвращается user endpoint.
- Attachment без storage/scanner fail-closed.

## 17. Уведомления и новости

- Каналы default-off; email требует верифицированного адреса.
- Quiet hours корректны через полночь и timezone; security bypass ограничен scheduling.
- Acknowledge идемпотентен и не меняет соседнее уведомление.
- News audience: OR внутри фильтра, AND между фильтрами; неизвестные даты и отсутствие consent исключают пользователя.
- Scheduled campaign можно отменить только до отправки.
- Push/email без провайдера не помечаются delivered.

## 18. Admin operations, incidents, legal и rollback

- Job inspect/preview/execute различает safe/unsafe/running/financial operations.
- Retry/cancel требуют допустимого статуса и command idempotency.
- Incident source immutable; workflow lifecycle хранит actor/reason/version.
- Ignore требует причину и будущий expiry.
- Legal preview показывает blockers, но не создаёт архив/удаление сам по себе.
- Rollback применяет только ready items и сохраняет поздние чужие изменения.
- Все критичные действия требуют permission + MFA critical window + audit.

## 19. Workers и расписание

Для news, incidents, retention, sanctions и diary-portions:

1. Запустите worker в одиночном режиме и при пустой очереди.
2. Добавьте due, future, stale, revoked и malformed задания.
3. Запустите два экземпляра конкурентно.
4. Проверьте lease/claim, retry/backoff, dead-letter/incident и метрики.
5. Перезапустите процесс посередине выполнения.

Ожидается: одно задание имеет одного исполнителя/эффект; lease не остаётся вечным; production использует shared lease backend. In-memory координация допустима только локально.

## 20. Надёжность и сбои

- БД недоступна: live может оставаться живым, ready падает, mutations не притворяются успешными.
- Медленный/оборванный клиент отменяет работу, когда это безопасно; поздний ответ не затирает новую сессию.
- Provider timeout/retry не создаёт двойной платёж, уведомление, списание квоты или публикацию.
- Shutdown перестаёт принимать новые запросы и завершает/освобождает активные работы.
- 10k+ тестовые наборы подтверждают pagination/index behavior без неограниченного ответа.

## 21. Производительность и утечки ресурсов

1. Isolated PostgreSQL acceptance должен выполнить latency pack, 40 параллельных запросов и forced-GC heap guard. Рост heap bounded request pack не превышает 96 МБ; p95 каждого локального operation budget остаётся внутри зафиксированного порога. Для диагностического замера через WAN/SSH допускается `ACCEPTANCE_REMOTE_LATENCY_MULTIPLIER` от 1 до 10. Если API и БД намеренно разделены WAN-туннелем, `ACCEPTANCE_REMOTE_FUNCTIONAL_ONLY=true` оставляет schema/SQL-plan/полный функциональный проход, но явно пропускает request-level latency/burst/heap pack. Ни один удалённый режим не заменяет локальный gate со значениями по умолчанию; режим и топология обязаны попасть в отчёт.
2. Проведите 30-минутный soak с постоянной смесью read/mutation, keep-alive и отменённых запросов. Каждую минуту фиксируйте process RSS/heap/external, event-loop lag, active handles, pool total/idle/waiting и PostgreSQL sessions. После прогрева метрики должны выйти на плато, а не расти линейно.
3. Повторите connect/disconnect, multipart abort, OCR/import timeout, provider timeout и graceful shutdown не менее 100 раз. Ожидается: streams/workers/timers/AbortSignal listeners освобождаются, временные buffers недостижимы после GC, соединения возвращаются в pool.
4. На high-cardinality fixtures снимите `EXPLAIN (ANALYZE, BUFFERS)` для shopping, family notes/chat, moderator queues, search и analytics. N+1, неограниченные выборки и сортировки с выходом в temp — FAIL.
5. Проверьте backpressure: при исчерпанном pool новые запросы ограниченно ждут/падают контролируемо, readiness отражает проблему, а восстановление БД возвращает сервис без перезапуска и без накопленной очереди обещаний.

## 22. Наблюдаемость

- Каждый запрос имеет bounded request/correlation ID.
- Метрики различают status/classification без high-cardinality user IDs.
- Логи достаточны для диагностики, но не содержат private payload.
- Alert sink и telemetry sink реально подключены в production; отсутствие является release gate.
- Audit и operational incident связываются с запросом без раскрытия секрета.

## 23. Сквозные сценарии

После отдельных проверок admin/frontend пройти:

1. Recipe submit → moderator approve → publish либо full-admin approve с немедленной публикацией; reject сохраняет старую публикацию, replace закрывает её, hide закрывает рецепт глобально, unpublish снимает только active publication. Любая full-admin moderation mutation (`approve/reject/hide/unpublish`) требует действующие `x-admin-unlock` и critical MFA-window до idempotency replay. Затем проверить frontend и admin-content readback по независимым `review`/`publication`: для active r1 + rejected r2 review указывает r2 и sanitized `publicReason`, publication — r1; internal notes не входят в эти оси, stale revision=409.
2. Support create → admin private/public actions → user readback.
3. Family invite/accept → shared plan/inventory/note → role/owner change.
4. Plus/Pro grant/freeze/revoke → quotas/AI/family coverage.
5. Content release → achievement/reputation publication → rollback.
6. News campaign → audience selection → exactly-once notification.
7. Account export/deletion lifecycle → blockers → finalization.

## 24. Критерии завершения

- Каждая OpenAPI operation привязана к test case и имеет positive/negative/auth/idempotency evidence.
- Модели ответа совпадают с текущим OpenAPI; frontend/admin snapshots синхронизированы.
- Все mutation подтверждены readback, БД и audit там, где он обязателен.
- Внешние интеграции либо проверены в sandbox, либо явно fail-closed.
- `npm run check`, isolated PostgreSQL acceptance, production build/start smoke и dependency audit зелёные.
- Latency/concurrency/heap guard, SQL optimization pack и длительный resource soak не показывают линейного роста памяти, handles, listeners, pool waiters или PostgreSQL sessions.
- Production blockers из `npm run ops:readiness`, `ops:topology` и `legal:readiness` закрыты или явно приняты владельцем до запуска.
- Тестовые данные удалены, база возвращена к baseline.

# Транзакционная почта аккаунта (checkpoint 5)

Транзакционная account-mail подсистема дополнительно проверяется `scripts/test-account-mail-postgres.mjs` внутри каждого isolated PostgreSQL 18 acceptance iteration: тест выполняет atomic enqueue под `meal_app`, claim/terminal finish под `meal_mail_worker`, append-only attempt и отрицательные privilege-проверки credential/session таблиц, затем полностью откатывает fixtures.

1. При отключённом `ACCOUNT_MAIL_ENABLED` production запросы, создающие account token, отвечают `503` и не сохраняют token/outbox частично.
2. При включённом режиме одна commit-транзакция создаёт token `cipher_key_version=2` и ровно одну delivery; rollback удаляет оба.
3. Два worker параллельно обрабатывают batch: каждый delivery имеет одного владельца/lease token и одну запись attempt на номер попытки.
4. Used/revoked/expired token не расшифровывается и заканчивается `skipped`; raw token отсутствует в delivery, attempt и логах.
5. SMTP acceptance сохраняет `accepted`; 450 планирует backoff, 550 даёт `failed`, timeout после неопределённой acceptance даёт terminal `unknown` без автоматической повторной отправки.
6. Перезапуск после send до DB commit заканчивает истёкший lease как `unknown`. Одинаковый delivery всегда использует одинаковый Message-ID.
7. Проверить четыре ссылки и subject в Mailpit/local sink, HTML/text parts и только HTTPS public origin.

# Reliability checkpoint 11 — production acceptance 03.11.2026

1. Выполнить `npm run check`, `npm run build` и `npm run audit:dependencies`. Ожидается: architecture/type/lint/format PASS, 395/395 unit/integration tests PASS, audit 0 vulnerabilities.
2. Сверить backend `contracts/openapi.json` с обоими consumers. Frontend generator должен сообщить OpenAPI `0.0.65` и 288 разрешённых операций; admin — 109. Нормализованный diff не допускается.
3. Подтвердить provider boundaries: без реального adapter операции оплаты, SMTP, external AI, scanner/public storage завершаются fail-closed и не создают частичный DB/audit/idempotency эффект. Web Push/OCR проверяются отдельными включёнными workers и их runbooks.
4. На VPS до restart записать schema version и безопасные агрегаты строк. Перезапустить PostgreSQL, storage и application containers, дождаться `healthy`, сравнить агрегаты и выполнить `sh /srv/meal/deployment/verify.sh --component all`.
5. Для frontend/admin выполнить application-only rollback на предыдущий immutable digest и roll-forward на зафиксированный current digest. PostgreSQL не откатывать; после каждого переключения обязательны component verify и финальный all verify.
6. Выполнить bounded public load. Глобальный backend limiter допускает не более 200 запросов/минуту на IP и после исчерпания возвращает `429`; это ожидаемая защита, а не повод повторять мутации. После окна limiter public ready/UI должны вернуться к `200`, RSS/PID и PostgreSQL sessions — к плато.
7. Проверить `meal-local-backup.timer`: enabled/active, последний `meal-local-backup.service` завершён с `Result=success`, restic snapshots читаются, следующий запуск — 01:00 Asia/Yekaterinburg. Не использовать несуществующее имя `meal-planner-local-backup.timer`.
8. Зафиксировать оставшиеся внешние gates отдельно: physical screen reader/device, production RUM/APM/cardinality, payment/ККТ, SMTP/DNS, external AI, scanner, offsite backup и юридическое approval.
