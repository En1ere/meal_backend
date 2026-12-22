import { readFile } from 'node:fs/promises';
try {
    const health = JSON.parse(await readFile('/run/meal-notification-email-worker/health.json', 'utf8'));
    const age = Date.now() - Date.parse(health.observedAt);
    if (health.state !== 'ok' || !Number.isFinite(age) || age > 90000) process.exit(1);
} catch {
    process.exit(1);
}
