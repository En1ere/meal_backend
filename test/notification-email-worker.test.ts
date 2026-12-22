import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { renderNotificationEmail } from '../src/modules/notification-email/public.js';

const text = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

void test('notification email template escapes content and binds links to configured origin', () => {
    const rendered = renderNotificationEmail('https://meal.example', 'admin-news', 1, {
        title: '<script>alert(1)</script>',
        newsId: '../private',
    });
    assert.doesNotMatch(rendered.html, /<script>/);
    assert.match(rendered.html, /&lt;script&gt;/);
    assert.match(rendered.text, /https:\/\/meal\.example\/news\/\.\.%2Fprivate/);
});

void test('schema v44 and grants keep notification email in an isolated durable queue', async () => {
    const [migration, manifestText, grants] = await Promise.all([
        text('database/migrations/044_notification_email_delivery.sql'),
        text('database/manifest.json'),
        text('database/application-grants.sql'),
    ]);
    const manifest = JSON.parse(manifestText) as {
        migrations: Array<{ version: number; file: string; sha256: string }>;
    };
    assert.deepEqual(
        manifest.migrations.find((entry) => entry.version === 44),
        {
            version: 44,
            file: '044_notification_email_delivery.sql',
            sha256: createHash('sha256').update(migration).digest('hex'),
        },
    );
    assert.match(migration, /CREATE TABLE meal\.notification_email_jobs/);
    assert.match(migration, /UNIQUE\(job_id,attempt\)/);
    assert.match(grants, /TO meal_notification_mail_worker/);
    assert.doesNotMatch(grants, /GRANT .*account_tokens.*meal_notification_mail_worker/);
});

void test('revoked or cancelled queued mail is claimed once and then skipped by send-time policy', async () => {
    const processor = await text('src/modules/notification-email/notification-email.processor.ts');
    const claim = processor.slice(processor.indexOf('async claim'), processor.indexOf('private async allowed'));
    const allowed = processor.slice(
        processor.indexOf('private async allowed'),
        processor.indexOf('private async finish'),
    );
    assert.match(claim, /j\.state in \('queued','deferred'\)/);
    assert.doesNotMatch(claim, /coalesce\(p\.enabled,false\)/);
    assert.match(allowed, /coalesce\(p\.enabled,false\)/);
    assert.match(allowed, /a\.status='published'/);
    assert.match(processor, /SEND_TIME_POLICY_REVOKED/);
});

void test('email webhook receives the exact raw body and notification preferences require a fresh worker', async () => {
    const [createApp, notifications] = await Promise.all([
        text('src/app/create-app.ts'),
        text('src/modules/notifications/notifications.service.ts'),
    ]);
    assert.match(createApp, /rawBody:\s*true/);
    assert.match(notifications, /worker_kind='notification_email'/);
    assert.match(notifications, /interval '90 seconds'/);
    assert.match(notifications, /notification_email_worker_unavailable/);
});
