#!/usr/bin/env sh
set -eu
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$SCRIPT_DIR/common.sh"
PASSWORD_FILE=${NOTIFICATION_EMAIL_RUNTIME_DATABASE_PASSWORD_FILE:-/etc/meal-planner/secrets/notification-email-runtime-database-password}
URL_FILE=${NOTIFICATION_EMAIL_WORKER_DATABASE_URL_FILE:-/etc/meal-planner/secrets/notification-email-worker-database-url}
load_deploy_environment
take_lock
require_file "$PASSWORD_FILE"
[ "$(stat -c %u "$PASSWORD_FILE")" = 0 ] || { echo "Notification email database password must be root-owned" >&2; exit 77; }
case "$(stat -c %a "$PASSWORD_FILE")" in 600|640) ;; *) echo "Password mode must be 0600 or 0640" >&2; exit 77 ;; esac
password=$(cat "$PASSWORD_FILE")
printf '%s\n' "$password" | grep -Eq '^[0-9a-f]{64}$' || { echo "Password must be random 32-byte lowercase hex" >&2; exit 65; }
postgres_id=$(compose ps -q postgres); [ -n "$postgres_id" ] || { echo "PostgreSQL container is not running" >&2; exit 69; }
container_secret="/tmp/meal-notification-email-runtime-password.$$"
trap 'docker exec --user root "$postgres_id" rm -f "$container_secret" >/dev/null 2>&1 || true' EXIT HUP INT TERM
docker cp "$PASSWORD_FILE" "$postgres_id:$container_secret"
docker exec --user root "$postgres_id" chown postgres:postgres "$container_secret"
docker exec --user postgres "$postgres_id" sh -ec 'p=$(cat "$1"); psql --username "$POSTGRES_USER" --dbname meal_planner_postgres --no-password --set ON_ERROR_STOP=1 --set p="$p"' sh "$container_secret" <<'SQL'
select 'create role meal_notification_mail_worker nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls' where not exists(select 1 from pg_roles where rolname='meal_notification_mail_worker') \gexec
select 'create role meal_notification_mail_runtime login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls' where not exists(select 1 from pg_roles where rolname='meal_notification_mail_runtime') \gexec
alter role meal_notification_mail_runtime password :'p';
revoke meal_app from meal_notification_mail_runtime;
grant meal_notification_mail_worker to meal_notification_mail_runtime with inherit false, set true;
grant connect on database meal_planner_postgres to meal_notification_mail_runtime;
SQL
directory=$(dirname "$URL_FILE"); [ -d "$directory" ] && [ ! -L "$directory" ] || { echo "Secret directory is unsafe" >&2; exit 77; }
temporary="$URL_FILE.tmp.$$"; umask 077
printf 'postgresql://meal_notification_mail_runtime:%s@postgres:5432/meal_planner_postgres?options=-c%%20role%%3Dmeal_notification_mail_worker\n' "$password" >"$temporary"
chown root:${MEAL_SECRETS_GID:-29001} "$temporary"; chmod 0640 "$temporary"; mv "$temporary" "$URL_FILE"
