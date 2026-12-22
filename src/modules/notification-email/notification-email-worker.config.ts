import { readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { z } from 'zod';

const bool = z.enum(['true', 'false']).transform((value) => value === 'true');
const schema = z.object({
    NODE_ENV: z.literal('production'),
    DATABASE_URL_FILE: z.string(),
    SMTP_PASSWORD_FILE: z.string(),
    SMTP_HOST: z.string().min(1).max(253),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535),
    SMTP_SECURE: bool,
    SMTP_REQUIRE_TLS: z.enum(['true']).transform(() => true),
    SMTP_USERNAME: z.string().min(1).max(320),
    SMTP_FROM: z.email().max(254),
    SMTP_REPLY_TO: z
        .string()
        .trim()
        .transform((value) => (value === '' ? undefined : value))
        .pipe(z.email().max(254).optional())
        .optional(),
    FRONTEND_ORIGIN: z.url(),
    NOTIFICATION_EMAIL_ENABLED: z.literal('true').transform(() => true),
    NOTIFICATION_EMAIL_WORKER_OWNER_ID: z.string().regex(/^[a-z][a-z0-9-]{2,63}$/),
    NOTIFICATION_EMAIL_WORKER_BATCH_SIZE: z.coerce.number().int().min(1).max(50).default(10),
    NOTIFICATION_EMAIL_WORKER_POLL_MS: z.coerce.number().int().min(250).max(60000).default(2000),
    NOTIFICATION_EMAIL_WORKER_LEASE_SECONDS: z.coerce.number().int().min(30).max(600).default(120),
    SMTP_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(10000),
    SMTP_SOCKET_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),
});

function secret(path: string, name: string) {
    if (!isAbsolute(path)) throw new Error(`${name} must be an absolute path`);
    const value = readFileSync(path, 'utf8').replace(/\r?\n$/, '');
    if (!value || /[\r\n\0]/.test(value)) throw new Error(`${name} must contain one non-empty line`);
    return value;
}

export type NotificationEmailWorkerConfig = ReturnType<typeof readNotificationEmailWorkerConfig>;
export function readNotificationEmailWorkerConfig(env: NodeJS.ProcessEnv) {
    if (env.DATABASE_URL || env.SMTP_PASSWORD) throw new Error('Notification email secrets must use *_FILE');
    const value = schema.parse(env);
    const databaseUrl = secret(value.DATABASE_URL_FILE, 'DATABASE_URL_FILE');
    const smtpPassword = secret(value.SMTP_PASSWORD_FILE, 'SMTP_PASSWORD_FILE');
    const database = new URL(databaseUrl);
    const origin = new URL(value.FRONTEND_ORIGIN);
    if (!['postgres:', 'postgresql:'].includes(database.protocol) || database.pathname !== '/meal_planner_postgres')
        throw new Error('Worker database must target meal_planner_postgres');
    if (origin.protocol !== 'https:' || origin.origin !== value.FRONTEND_ORIGIN)
        throw new Error('FRONTEND_ORIGIN must be an HTTPS origin');
    if (!value.SMTP_SECURE && value.SMTP_PORT === 465) throw new Error('Port 465 requires SMTP_SECURE=true');
    if (
        value.NOTIFICATION_EMAIL_WORKER_LEASE_SECONDS * 1000 <
        value.SMTP_CONNECTION_TIMEOUT_MS + value.SMTP_SOCKET_TIMEOUT_MS + 10_000
    )
        throw new Error('Worker lease must cover SMTP timeouts and shutdown margin');
    return { ...value, databaseUrl, smtpPassword };
}
