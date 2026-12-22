import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Kysely, PostgresDialect, sql } from 'kysely';
import pg from 'pg';
import {
    MediaProcessor,
    MediaProcessorRepository,
    MediaProcessorStorage,
    readMediaProcessorConfig,
} from '../dist/src/modules/media-processing/public.js';
import { databasePoolConfig } from '../dist/src/infrastructure/database/database.service.js';

const config = readMediaProcessorConfig(process.env);
let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => (stopping = true));
const health = async (state) =>
    writeFile(
        '/run/meal-media-processor/health.json',
        JSON.stringify({ state, observedAt: new Date().toISOString() }),
        { mode: 0o600 },
    );

if (!config.enabled) {
    while (!stopping) {
        await health('disabled');
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 30_000));
    }
} else {
    const pool = new pg.Pool({
        ...databasePoolConfig(config.databaseUrl),
        max: 1,
        connectionTimeoutMillis: 3_000,
        statement_timeout: 10_000,
        application_name: 'meal-media-processor',
    });
    pool.on('error', () => console.error('media_processor database_error'));
    const db = new Kysely({ dialect: new PostgresDialect({ pool }) });
    const repository = new MediaProcessorRepository(
        db,
        config.MEDIA_PROCESSOR_OWNER_ID,
        config.MEDIA_PROCESSOR_LEASE_SECONDS,
        config.MEDIA_PROCESSOR_MAX_ATTEMPTS,
    );
    const storage = new MediaProcessorStorage(config);
    const processor = new MediaProcessor(config, repository, storage, resolve('scripts/run-image-cdr-child.mjs'));
    while (!stopping) {
        let state = 'ok';
        try {
            await processor.runOnce();
        } catch {
            state = 'degraded';
            console.error('media_processor cycle_failed');
        }
        try {
            await sql`insert into meal.media_worker_heartbeats(worker_kind,owner_id,state,observed_at)
              values('image_cdr',${config.MEDIA_PROCESSOR_OWNER_ID},${state},now()) on conflict(worker_kind) do update set
              owner_id=excluded.owner_id,state=excluded.state,observed_at=excluded.observed_at,
              version=meal.media_worker_heartbeats.version+1`.execute(db);
        } catch {
            state = 'degraded';
            console.error('media_processor heartbeat_failed');
        }
        await health(state);
        await new Promise((resolveDelay) => setTimeout(resolveDelay, config.MEDIA_PROCESSOR_POLL_MS));
    }
    storage.destroy();
    await db.destroy();
}
