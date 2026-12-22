import { writeFile } from 'node:fs/promises';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import {
    NotificationEmailProcessor,
    readNotificationEmailWorkerConfig,
    SmtpNotificationEmailProvider,
} from '../dist/src/modules/notification-email/public.js';
import { databasePoolConfig } from '../dist/src/infrastructure/database/database.service.js';
const config = readNotificationEmailWorkerConfig(process.env);
const pool = new pg.Pool({
    ...databasePoolConfig(config.databaseUrl),
    max: 2,
    connectionTimeoutMillis: 3000,
    statement_timeout: 10000,
    application_name: 'meal-notification-email-worker',
});
pool.on('error', () => console.error('notification_email_worker database_error'));
const db = new Kysely({ dialect: new PostgresDialect({ pool }) });
const processor = new NotificationEmailProcessor(db, config, new SmtpNotificationEmailProvider(config));
let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT'])
    process.on(signal, () => {
        stopping = true;
    });
while (!stopping) {
    let state = 'ok';
    try {
        await processor.runOnce();
    } catch {
        state = 'degraded';
        try {
            await processor.heartbeat('degraded', 0);
        } catch {
            console.error('notification_email_worker heartbeat_failed');
        }
        console.error('notification_email_worker cycle_failed');
    }
    await writeFile(
        '/run/meal-notification-email-worker/health.json',
        JSON.stringify({ state, observedAt: new Date().toISOString() }),
        { mode: 0o600 },
    );
    await new Promise((resolve) => setTimeout(resolve, config.NOTIFICATION_EMAIL_WORKER_POLL_MS));
}
await db.destroy();
