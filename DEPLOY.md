# Автономный деплой Meal Planner на сервер

Этот runbook предназначен для агента, которому отдельно переданы доступ к серверу и production-значения. Он разворачивает четыре части системы: PostgreSQL, backend, пользовательский frontend и admin SPA.

Основной сценарий рассчитан на Ubuntu 24.04, Docker Engine с Compose v2, host Nginx и systemd. Репозитории независимы:

- `meal_backend` — API, PostgreSQL, миграции, workers и общий server control plane;
- `meal_frontend` — Next.js-приложение;
- `meal_admin` — React/Vite admin SPA.

Секреты не записывать в этот файл, Git, shell history, CI output или отчёт. Значения из примеров всегда заменяются входными данными.

## 1. Результат и границы

После успешного выполнения:

- пользовательский HTTPS-домен отдаёт frontend и same-origin `/api`;
- отдельный admin HTTPS-домен отдаёт admin SPA и same-origin `/api`;
- backend доступен Nginx только через `127.0.0.1:3001`;
- frontend и admin слушают только `127.0.0.1:3000` и `127.0.0.1:3002`;
- PostgreSQL 18 доступен только во внутренней Docker-сети, без host port;
- активные images зафиксированы как immutable `image@sha256:<digest>`;
- схема БД мигрирована, application grants применены;
- хранится ровно одна подтверждённая логическая копия PostgreSQL: один `.dump` и его `.sha256` sidecar;
- AI HTTP-контур остаётся временно отключённым и отвечает `503 AI_TEMPORARILY_DISABLED`.

Одна backup-копия на том же сервере не защищает от потери диска или VPS. Это принятая владельцем ограниченная retention-политика, а не полноценный disaster recovery.

## 2. Обязательные входные данные

До любых изменений агент должен получить и проверить:

| Вход             | Требование                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| SSH              | host/IP, port, user, private key или другой согласованный способ входа                              |
| Privilege        | non-interactive `sudo` для установки bootstrap-файлов и allowlisted `/usr/local/sbin/meal-deploy`   |
| Домены           | отдельные FQDN для frontend и admin                                                                 |
| DNS              | право создать/проверить A и, если используется, AAAA записи                                         |
| TLS              | email для Certbot и разрешение выпустить сертификат для обоих доменов                               |
| Git              | доступ к exact revisions трёх репозиториев                                                          |
| Registry         | доступ сервера к GHCR и три immutable image references с digest                                     |
| PostgreSQL image | immutable PostgreSQL 18 image reference с digest                                                    |
| Database mode    | явно `fresh` или `restore`; для `restore` — путь к dump и утверждённый SHA-256                      |
| Secrets          | значения для файлов из раздела 7, переданные вне Git                                                |
| Admin access     | для `restore` — существующий admin с MFA; для `fresh` — утверждённая production bootstrap-процедура |
| Legal mode       | для production — `approved`; `demonstration` только для явно согласованного технического стенда     |

Если отсутствует хотя бы один обязательный вход, database mode неясен, домены совпадают, revision не является полным 40-символьным SHA или image не содержит digest — остановиться и запросить данные. Не придумывать значения.

Штатная команда `npm run admin:bootstrap` разрешена только в `development/test` и не создаёт первого production-admin. Полный fresh production deploy нельзя объявить завершённым без отдельно утверждённой production bootstrap-процедуры. Альтернатива — restore проверенного dump, уже содержащего действующего администратора с MFA.

## 3. Неизменяемые правила

1. Не собирать production images на сервере и не использовать mutable tags (`latest`, branch tag, semver tag без digest).
2. Не публиковать порты `3000`, `3001`, `3002` и `5432` во внешний интерфейс.
3. Frontend и admin используют разные origins. Для credential cookies запрещён CORS `*`.
4. Сначала backend и schema, затем frontend и admin, затем Nginx/public smoke.
5. Backend rollout останавливает writers, создаёт backup, выполняет forward migration и только затем запускает runtime.
6. Не откатывать БД автоматически. Restore всегда отдельное разрушительное решение с подтверждением потери данных после backup time.
7. Не включать AI worker, account mail, media, OCR или Web Push без отдельной задачи и профильного runbook.
8. Не считать deploy успешным до public smoke и записи release evidence.

## 4. Локальная подготовка release

Работать из чистых checkout exact revisions. В каждом репозитории подтвердить `git status --short` без незакоммиченных файлов.

Backend:

```powershell
npm ci
npm run check
npm run build
npm audit --omit=dev --audit-level=high
```

Frontend:

```powershell
npm ci
npm run check
npm run build
npm audit --audit-level=high
node front/scripts/check-backend-contract.mjs ..\meal_backend\contracts\openapi.json
```

Admin:

```powershell
npm ci
$env:QA_OUTPUT_DIR='<отдельный временный каталог>'
npm run check
npm run build
npm audit --audit-level=high
node scripts/check-backend-contract.mjs ..\meal_backend\contracts\openapi.json
```

Любая ошибка блокирует deployment. Mock/E2E не заменяют contract check и production build.

## 5. Production images

Рекомендуемый путь — workflows `.github/workflows/deploy.yml` соответствующих репозиториев. Они собирают:

- `ghcr.io/en1ere/meal_backend`;
- `ghcr.io/en1ere/meal_frontend`;
- `ghcr.io/en1ere/meal_admin`.

Для каждого image зафиксировать:

```text
component=<backend|frontend|admin>
source_revision=<40-char git SHA>
image=<registry/repository@sha256:64-hex-digest>
package_version=<version from package.json>
```

Production frontend image обязан собираться со следующими build args:

```text
NEXT_PUBLIC_API_MODE=real
NEXT_PUBLIC_LEGAL_EVIDENCE_MODE=approved
NEXT_PUBLIC_APP_VERSION=<exact front/package.json version>
BACKEND_ORIGIN=http://backend:3001
```

Backend обязан использовать тот же `LEGAL_EVIDENCE_MODE=approved`. Для согласованного demonstration-стенда оба значения одновременно меняются на `demonstration`; смешивать режимы запрещено. Admin Dockerfile фиксирует `VITE_API_MODE=real`, а workflow передаёт exact `VITE_APP_VERSION`.

Если workflows уже имеют рабочий GitHub Environment и SSH deploy credentials, допустимо использовать их штатный deploy job. Если агент разворачивает сервер вручную, workflow используется только для сборки/push image; на сервер передаётся digest reference, а deployment выполняется allowlisted helper из раздела 11.

## 6. Server preflight

Выполнить read-only проверки:

```sh
uname -a
cat /etc/os-release
docker version
docker compose version
nginx -v
systemctl is-active docker
df -h /
free -h
sudo ss -lntup
sudo ufw status verbose
```

Требования:

- Ubuntu 24.04;
- Docker и Compose v2 работают;
- достаточно места для четырёх images, PostgreSQL volume, нового dump и кратковременного хранения старого и нового dump;
- наружу разрешены только согласованный SSH port, `80/tcp` и `443/tcp`;
- Docker subnets `172.30.0.0/24` и `172.31.0.0/24` не конфликтуют с host/VPN routes;
- отсутствуют неизвестные процессы на loopback-портах 3000–3002;
- hostname/IP совпадает с переданным сервером.

Если сервер ещё не подготовлен, установить Docker Engine/Compose из официального репозитория Docker, Nginx, Certbot с Nginx plugin, `curl`, `jq`, `openssl`, `flock` и `ca-certificates`. После установки повторить preflight. Не использовать непроверенный convenience script.

## 7. Каталоги и секреты

Скопировать каталог `meal_backend/deploy` exact backend revision на сервер как `/srv/meal/deployment`. Затем:

```sh
sudo install -d -o root -g root -m 0755 /srv/meal/deployment
sudo install -d -o root -g root -m 0750 /etc/meal-planner
getent group meal-secrets >/dev/null || sudo groupadd --system --gid 29001 meal-secrets
getent group meal-deploy >/dev/null || sudo groupadd --system meal-deploy
sudo install -d -o root -g meal-secrets -m 0750 /etc/meal-planner/secrets
sudo install -d -o root -g root -m 0700 /var/lib/meal-planner/deployments
sudo install -d -o root -g root -m 0700 /var/backups/meal-planner
```

Установить обязательный observability host path. Даже при отключённом чтении snapshot bind mount должен существовать с exact owner/mode:

```sh
sudo install -o root -g root -m 0644 /srv/meal/deployment/sysusers.d/meal-observability.conf /etc/sysusers.d/meal-observability.conf
sudo install -o root -g root -m 0644 /srv/meal/deployment/tmpfiles.d/meal-observability.conf /etc/tmpfiles.d/meal-observability.conf
sudo systemd-sysusers /etc/sysusers.d/meal-observability.conf
sudo systemd-tmpfiles --create /etc/tmpfiles.d/meal-observability.conf
test "$(stat -c '%u %g %a' /var/lib/meal-planner/observability)" = '0 29002 2750'
```

Установить control plane:

```sh
sudo install -o root -g root -m 0755 /srv/meal/deployment/meal-deploy /usr/local/sbin/meal-deploy
sudo install -o root -g root -m 0644 /srv/meal/deployment/systemd/meal-planner-compose.service /etc/systemd/system/meal-planner-compose.service
sudo install -o root -g root -m 0644 /srv/meal/deployment/meal-deploy.sudoers /etc/sudoers.d/meal-deploy
sudo visudo -cf /etc/sudoers.d/meal-deploy
sudo systemctl daemon-reload
```

Добавить только согласованного deploy-user в группу `meal-deploy`, затем начать новую SSH-сессию для применения membership:

```sh
sudo usermod --append --groups meal-deploy <deploy-user>
```

Не выдавать deploy-user произвольный passwordless root shell.

Создать вне shell history следующие root-owned файлы:

| Файл                                                   | Содержимое                                           |
| ------------------------------------------------------ | ---------------------------------------------------- |
| `/etc/meal-planner/secrets/postgres-password`          | owner password PostgreSQL                            |
| `/etc/meal-planner/secrets/runtime-database-password`  | отдельный password роли `meal_runtime`               |
| `/etc/meal-planner/secrets/backend-database-url`       | URI роли `meal_runtime` с `options=-c role=meal_app` |
| `/etc/meal-planner/secrets/backend-security-key`       | случайный application security key                   |
| `/etc/meal-planner/secrets/backend-mfa-encryption-key` | отдельный случайный MFA encryption key               |
| `/etc/meal-planner/secrets/migration.pgpass`           | pgpass только для migration owner                    |

Требования к URI:

```text
postgresql://meal_runtime:<URL-ENCODED-PASSWORD>@postgres:5432/meal_planner_postgres?options=-c%20role%3Dmeal_app
```

Требования к pgpass:

```text
postgres:5432:meal_planner_postgres:meal_owner:<OWNER-PASSWORD>
```

Права:

```sh
sudo chown -R root:meal-secrets /etc/meal-planner/secrets
sudo chmod 0750 /etc/meal-planner/secrets
sudo find /etc/meal-planner/secrets -type f -exec chmod 0640 {} \;
```

Не выводить содержимое файлов для проверки. Проверять только наличие, owner, mode и ненулевой размер.

## 8. Non-secret deployment environment

Создать root-owned `/etc/meal-planner/deploy.env` с mode `0640`. Значения в угловых скобках заменить:

```dotenv
POSTGRES_IMAGE=<postgres-18-image@sha256:digest>
BACKEND_IMAGE=<backend-image@sha256:digest>
FRONTEND_IMAGE=<frontend-image@sha256:digest>
ADMIN_IMAGE=<admin-image@sha256:digest>
BACKEND_VERSION=<backend-package-version>
LEGAL_EVIDENCE_MODE=approved

FRONTEND_ORIGIN=https://<frontend-fqdn>
ADMIN_FRONTEND_ORIGIN=https://<admin-fqdn>
PUBLIC_ORIGIN=https://<frontend-fqdn>
ADMIN_PUBLIC_ORIGIN=https://<admin-fqdn>
TRUSTED_PROXY_CIDRS=<exact-trusted-host-proxy-cidr>
ADMIN_ALLOWED_IPS=<optional-admin-ip-allowlist>
OBSERVABILITY_HOST_SNAPSHOT_ENABLED=false
OBSERVABILITY_HOST_SNAPSHOT_FILE=/run/meal-observability/current.json

POSTGRES_USER=meal_owner
MIGRATION_DATABASE_USER=meal_owner
MIGRATION_ENVIRONMENT=production
MEAL_NETWORK_SUBNET=172.30.0.0/24
MEAL_EGRESS_SUBNET=172.31.0.0/24

ACCOUNT_MAIL_ENABLED=false
MEDIA_STORAGE_ENABLED=false
MEDIA_PROCESSOR_ENABLED=false
OCR_PREVIEW_ENABLED=false
WEB_PUSH_ENABLED=false
AI_WORKER_ENABLED=false
```

Проверить конфигурацию без запуска:

```sh
sudo sh -c 'cd /srv/meal/deployment && docker compose --env-file /etc/meal-planner/deploy.env -f compose.production.yml config --quiet'
```

Запрещено добавлять secrets в `deploy.env`.

`TRUSTED_PROXY_CIDRS` должен в точности совпадать с gateway Docker-сети `meal-egress` в формате `/32`, а не со всей RFC1918 subnet. Для стандартной `172.31.0.0/24` ожидается `172.31.0.1/32`, но значение обязательно подтвердить после создания сети:

```sh
docker network inspect meal-egress --format '{{(index .IPAM.Config 0).Gateway}}'
```

После проверки записать `<gateway>/32` в `deploy.env`; `deploy/verify.sh` отклонит расхождение.

## 9. DNS, TLS и Nginx

1. Проверить A-записи обоих доменов с двух независимых resolvers. Если существует AAAA, он обязан указывать на этот сервер и IPv6 ingress должен работать; иначе удалить ошибочный AAAA.
2. До выпуска сертификата использовать временный HTTP-only vhost с ACME challenge.
3. Выпустить один ECDSA SAN certificate:

```sh
sudo certbot certonly --nginx --cert-name <frontend-fqdn> \
  -d <frontend-fqdn> -d <admin-fqdn> --key-type ecdsa
```

4. Создать production site на основе `deploy/nginx/meal-planner.conf`. Если FQDN отличаются от template, заменить основные домены и certificate paths, а legacy alias-блоки template удалить целиком — не переносить чужие технические домены.
5. Для первого TLS smoke временно закомментировать `Strict-Transport-Security`; template уже содержит этот header, поэтому копировать его дословно до проверки нельзя.
6. Включить site, проверить и reload:

```sh
sudo ln -sfn /etc/nginx/sites-available/meal-planner /etc/nginx/sites-enabled/meal-planner
sudo nginx -t
sudo systemctl reload nginx
sudo certbot renew --dry-run
```

7. После успешного HTTPS, auth и API smoke раскомментировать HSTS, снова выполнить `nginx -t` и reload.

Порядок TLS обязателен: DNS → HTTP-only vhost → `nginx -t` → reload → Certbot → TLS vhost без HSTS → smoke → HSTS. Nginx обязан передавать `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto https`; `/api/` обоих origins направляется на `127.0.0.1:3001`.

## 10. PostgreSQL: fresh или restore

### 10.1. Общая подготовка

Подтянуть immutable images и поднять только PostgreSQL:

```sh
sudo sh -c 'cd /srv/meal/deployment && docker compose --env-file /etc/meal-planner/deploy.env -f compose.production.yml pull postgres backend'
sudo sh -c 'cd /srv/meal/deployment && docker compose --env-file /etc/meal-planner/deploy.env -f compose.production.yml up -d postgres'
```

Дождаться healthy и убедиться, что `5432` не опубликован на host.

### 10.2. Fresh database

Fresh разрешён только при пустой схеме `meal`. Под owner-сессией создать все роли, на которые ссылаются application grants. Password `meal_runtime` читается внутри контейнера из `/run/secrets/runtime_database_password` и не печатается:

```sh
sudo sh -eu <<'SH'
cd /srv/meal/deployment
docker compose --env-file /etc/meal-planner/deploy.env -f compose.production.yml exec -T postgres sh -ec '
  runtime_password=$(cat /run/secrets/runtime_database_password)
  exec psql --username "$POSTGRES_USER" --dbname meal_planner_postgres --no-password \
    --set ON_ERROR_STOP=1 --set runtime_password="$runtime_password"
' <<'SQL'
select 'create role meal_app nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls'
where not exists(select 1 from pg_roles where rolname='meal_app') \gexec
select 'create role meal_runtime login inherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls'
where not exists(select 1 from pg_roles where rolname='meal_runtime') \gexec
select 'create role meal_mail_worker nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls'
where not exists(select 1 from pg_roles where rolname='meal_mail_worker') \gexec
select 'create role meal_media_worker nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls'
where not exists(select 1 from pg_roles where rolname='meal_media_worker') \gexec
alter role meal_app nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
alter role meal_runtime login inherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls password :'runtime_password';
alter role meal_mail_worker nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
alter role meal_media_worker nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant meal_app to meal_runtime with inherit true, set true;
SQL
SH
```

Перед продолжением проверить в `pg_roles`, что:

- `meal_app`, `meal_mail_worker`, `meal_media_worker` — `NOLOGIN NOINHERIT` без повышенных атрибутов;
- `meal_runtime` — `LOGIN INHERIT` без повышенных атрибутов;
- membership `meal_app → meal_runtime` имеет `inherit_option=true`, `set_option=true`, `admin_option=false`;
- `meal_runtime` не состоит в `meal_mail_worker` и `meal_media_worker`.

Затем выполнить миграции, минимальные reference data и grants именно в этом порядке:

```sh
sudo sh -c 'cd /srv/meal/deployment && docker compose --env-file /etc/meal-planner/deploy.env --profile tools -f compose.production.yml run --rm migrate'
sudo sh -c 'cd /srv/meal/deployment && docker compose --env-file /etc/meal-planner/deploy.env --profile tools -f compose.production.yml run --rm --no-deps --entrypoint cat migrate database/reference-data.sql | docker compose --env-file /etc/meal-planner/deploy.env -f compose.production.yml exec -T postgres psql --username meal_owner --dbname meal_planner_postgres --no-password --set ON_ERROR_STOP=1'
sudo sh -c 'cd /srv/meal/deployment && docker compose --env-file /etc/meal-planner/deploy.env --profile tools -f compose.production.yml run --rm --no-deps --entrypoint cat migrate database/application-grants.sql | docker compose --env-file /etc/meal-planner/deploy.env -f compose.production.yml exec -T postgres psql --username meal_owner --dbname meal_planner_postgres --no-password --set ON_ERROR_STOP=1'
```

Reference data должны содержать только семь единиц измерения и три тарифных продукта. Затем проверить secret backend URI и фактическую role chain без печати URI:

```sh
sudo sh -c 'cd /srv/meal/deployment && docker compose --env-file /etc/meal-planner/deploy.env -f compose.production.yml run --rm --no-deps backend node --input-type=module --eval '\''
  import fs from "node:fs";
  import pg from "pg";
  const connectionString = fs.readFileSync(process.env.DATABASE_URL_FILE, "utf8").trim();
  const client = new pg.Client({ connectionString });
  try {
    await client.connect();
    const result = await client.query("select session_user, current_user");
    const row = result.rows[0];
    if (row?.session_user !== "meal_runtime" || row?.current_user !== "meal_app") process.exit(65);
  } finally { await client.end().catch(() => undefined); }
'\'''
```

Ожидается `meal_runtime/meal_app`. Любое другое значение блокирует запуск backend.

Если схема не пуста, fresh initialization запрещён.

Fresh production остаётся незавершённым до появления утверждённого первого admin. Не запускать development/test bootstrap против production DB.

### 10.3. Restore existing database

До restore проверить dump и checksum, остановить все writers и подтвердить, что новый target volume/database не содержит таблиц `meal`. In-place restore в текущий volume этим helper запрещён. Использовать только штатный helper:

```sh
sudo sh /srv/meal/deployment/bootstrap-restore.sh \
  --dump <absolute-root-owned-dump-path> \
  --sha256 <approved-lowercase-sha256>
```

Helper проверяет checksum, роли, PostgreSQL major, migration manifest, grants и фактическую цепочку `session_user=meal_runtime` → `current_user=meal_app`. При ошибке не продолжать вручную.

## 11. Первый запуск компонентов

Для уже подготовленного сервера и каждого обычного release использовать только allowlisted helper:

```sh
sudo -n /usr/local/sbin/meal-deploy backend '<backend-image@sha256:digest>' '<backend-40-char-sha>'
sudo -n /usr/local/sbin/meal-deploy frontend '<frontend-image@sha256:digest>' '<frontend-40-char-sha>'
sudo -n /usr/local/sbin/meal-deploy admin '<admin-image@sha256:digest>' '<admin-40-char-sha>'
```

Порядок обязателен. Backend helper:

- берёт deploy lock;
- останавливает backend/workers;
- создаёт и проверяет predeploy dump;
- выполняет миграции и application grants;
- запускает backend/workers;
- проверяет health/readiness;
- сохраняет release evidence.

Frontend/admin helper не меняет БД и при неуспехе возвращает предыдущий image digest.

После первого успешного запуска:

```sh
sudo systemctl enable --now meal-planner-compose.service
sudo systemctl status meal-planner-compose.service --no-pager
sudo sh /srv/meal/deployment/verify.sh --component all
```

## 12. Политика одной backup-копии PostgreSQL

Одна логическая копия — это пара:

```text
/var/backups/meal-planner/predeploy-<UTC>.dump
/var/backups/meal-planner/predeploy-<UTC>.dump.sha256
```

Правила ротации:

1. Старую подтверждённую копию не удалять заранее.
2. Новый dump сначала создаётся как `.partial`.
3. `deploy/backup.sh` проверяет ненулевой размер, `pg_restore --list`, затем атомарно переименовывает файл, создаёт SHA-256 и выставляет `0600`.
4. После успешного backend deploy прочитать новый путь из `/var/lib/meal-planner/deployments/current-backend/backup.path`.
5. Проверить, что resolved path находится непосредственно в `/var/backups/meal-planner`, соответствует `predeploy-*.dump`, checksum проходит, owner `root`, mode `0600`.
6. Сначала вывести список всех остальных `predeploy-*.dump` и sidecars. Только после проверки exact paths удалить предыдущую пару.
7. После ротации должно остаться ровно по одному `.dump` и `.dump.sha256`, относящихся к одному timestamp.
8. Если новый backup или deploy не прошёл, удалить только `.partial`; предыдущую подтверждённую копию сохранить.

После успешного deploy выполнить ротацию этим ограниченным скриптом. Он отказывается работать с путём вне exact backup root и сначала печатает удаляемые пары:

```sh
sudo sh -eu <<'SH'
root=/var/backups/meal-planner
state=$(readlink -f /var/lib/meal-planner/deployments/current-backend)
keep=$(readlink -f "$(cat "$state/backup.path")")
case "$keep" in "$root"/predeploy-*.dump) ;; *) echo "Unsafe backup path: $keep" >&2; exit 64 ;; esac
[ -f "$keep" ] && [ ! -L "$keep" ] && [ -f "$keep.sha256" ] && [ ! -L "$keep.sha256" ]
[ "$(stat -c '%u %a' "$keep")" = '0 600' ]
[ "$(stat -c '%u %a' "$keep.sha256")" = '0 600' ]
(cd "$root" && sha256sum --check "$(basename "$keep.sha256")")
for dump in "$root"/predeploy-*.dump; do
    [ -e "$dump" ] || continue
    [ -f "$dump" ] && [ ! -L "$dump" ] && [ -f "$dump.sha256" ] && [ ! -L "$dump.sha256" ] || {
        echo "Incomplete or unsafe backup pair: $dump" >&2; exit 65;
    }
done
for sidecar in "$root"/predeploy-*.dump.sha256; do
    [ -e "$sidecar" ] || continue
    dump=${sidecar%.sha256}
    [ -f "$dump" ] && [ ! -L "$dump" ] || { echo "Orphan sidecar: $sidecar" >&2; exit 65; }
done
for old in "$root"/predeploy-*.dump; do
    [ -e "$old" ] || continue
    if [ "$old" != "$keep" ]; then
        printf 'Removing verified old pair: %s\n' "$(readlink -f "$old")" "$(readlink -f "$old.sha256")"
    fi
done
for old in "$root"/predeploy-*.dump; do
    [ -e "$old" ] || continue
    [ "$old" = "$keep" ] || rm -- "$old.sha256" "$old"
done
[ "$(find "$root" -maxdepth 1 -type f -name 'predeploy-*.dump' | wc -l)" -eq 1 ]
[ "$(find "$root" -maxdepth 1 -type f -name 'predeploy-*.dump.sha256' | wc -l)" -eq 1 ]
SH
```

Кратковременное существование старой и новой пары во время проверки обязательно. Требование retention=1 применяется после успешной проверки, иначе появляется окно без возможности восстановления.

Не включать `meal-local-backup.timer`: текущий `deploy/local-backup.sh` использует retention `7 daily + 4 weekly` и нарушает требование одной копии. Если timer уже установлен:

```sh
sudo systemctl disable --now meal-local-backup.timer
```

Перед удалением старого backup агент обязан показать resolved exact paths в отчёте. Не использовать широкие globs за пределами `/var/backups/meal-planner`.

## 13. Обязательный post-deploy smoke

На сервере:

```sh
sudo sh /srv/meal/deployment/stack.sh status
sudo sh /srv/meal/deployment/verify.sh --component all
curl --fail --silent --show-error http://127.0.0.1:3001/health/live
curl --fail --silent --show-error http://127.0.0.1:3001/health/ready
curl --fail --silent --show-error http://127.0.0.1:3000/healthz
curl --fail --silent --show-error http://127.0.0.1:3002/healthz
```

С внешней машины проверить:

- `https://<frontend-fqdn>/` → 200;
- `https://<frontend-fqdn>/health/live` → 200;
- `https://<frontend-fqdn>/health/ready` → 200;
- anonymous protected user API → контролируемый 401 JSON;
- `https://<admin-fqdn>/` и прямой admin deep link → 200;
- anonymous protected admin API → контролируемый 401 JSON;
- user login/logout и admin password → MFA → dashboard → logout;
- frontend `/ai/**` → 404;
- прямые user/admin AI API после auth → 503, без provider calls;
- браузер не получает mixed content, CORS/CSRF errors, source maps, secrets или uncaught errors;
- извне недоступны `3000`, `3001`, `3002`, `5432`;
- `certbot renew --dry-run` успешен.

Из `meal_frontend` с явно заданными origins выполнить live integration smoke:

```powershell
$env:BACKEND_ORIGIN='https://<frontend-fqdn>'
$env:CLIENT_ORIGIN='https://<frontend-fqdn>'
$env:ADMIN_ORIGIN='https://<admin-fqdn>'
npm run test:integration
```

## 14. Rollback

### Frontend или admin

Вернуть предыдущий digest из `/var/lib/meal-planner/deployments/current-<component>/previous.image`:

```sh
sudo env ALLOW_APPLICATION_ROLLBACK=true \
  sh /srv/meal/deployment/rollback.sh --component <frontend|admin>
```

Повторить public health, deep-link и auth smoke.

### Backend

Backend image rollback допустим только при доказанной совместимости текущей schema с previous image. Использовать root-owned compatibility evidence и штатный helper. Если migration не backward-compatible — не откатывать image автоматически; выбрать fix-forward или maintenance restore.

### Database restore

Restore уничтожает изменения после времени backup. До команды агент обязан:

1. сообщить backup timestamp и SHA-256;
2. остановить все writers;
3. подтвердить exact target volume/database;
4. получить отдельное явное разрешение владельца на потерю более новых данных;
5. выполнить restore по `docs/backup-recovery.md` или `deploy/bootstrap-restore.sh` только в fresh target;
6. повторить grants, schema/readiness и весь smoke.

## 15. Финальный отчёт агента

Агент возвращает владельцу:

- три source revisions, package versions и immutable image digests;
- UTC start/end deployment;
- домены и certificate SAN без secret material;
- database mode, schema version и migration result;
- путь единственной backup-пары, размер, SHA-256, owner/mode;
- результаты local/public health, auth, integration и port exposure checks;
- release evidence directories;
- все отклонения, непроведённые проверки и внешние gates.

Не сообщать «деплой завершён», если хотя бы один обязательный smoke не выполнен.

## 16. Подробные приложения

- общий infrastructure/control-plane runbook — `docs/DEPLOYMENT.md`;
- backup и restore — `docs/backup-recovery.md`;
- первый admin — `docs/FIRST_ADMIN.md`;
- backend readiness — `README.md`, `deploy/verify.sh`;
- frontend component details — `meal_frontend/DEPLOYMENT.md`;
- admin component details — `meal_admin/DEPLOYMENT.md`;
- account mail — `docs/ACCOUNT_MAIL_RUNBOOK.md`;
- media/OCR — `docs/MEDIA_STORAGE.md`, `docs/OCR_PREVIEW.md`;
- Web Push — `docs/WEB_PUSH.md`;
- AI worker — `docs/AI_WORKER.md`.
