import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { HttpsMalwareScannerProvider } from '../src/modules/media-processing/public.js';

const text = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

void test('schema v45 binds staff media and keeps hide link-local', async () => {
    const [migration, manifestText] = await Promise.all([
        text('database/migrations/045_staff_media_governance.sql'),
        text('database/manifest.json'),
    ]);
    const manifest = JSON.parse(manifestText) as {
        migrations: Array<{ version: number; file: string; sha256: string }>;
    };
    assert.deepEqual(
        manifest.migrations.find((entry) => entry.version === 45),
        {
            version: 45,
            file: '045_staff_media_governance.sql',
            sha256: createHash('sha256').update(migration).digest('hex'),
        },
    );
    assert.match(migration, /governed_resource_key/);
    assert.match(migration, /moderation_state/);
    assert.match(migration, /malware_scanner/);
    assert.doesNotMatch(migration, /moderation_state='hidden'.*media_assets.*deleted/s);
});

void test('scanner adapter rejects oversized response before JSON parsing', async () => {
    const provider = new HttpsMalwareScannerProvider('https://scanner.example/v1/scan', 'token', 1_000, () =>
        Promise.resolve(
            new Response('x', {
                status: 200,
                headers: { 'content-type': 'application/json', 'content-length': '65537' },
            }),
        ),
    );
    await assert.rejects(
        provider.scan({
            assetId: '00000000-0000-4000-8000-000000000001',
            objectKey: 'quarantine/object',
            purpose: 'support_attachment',
            mime: 'image/png',
            sizeBytes: 10,
            checksum: `sha256:${'a'.repeat(64)}`,
            retentionClass: 'private-support-v1',
            policyVersion: 'malware-scan-v1',
        }),
        /too_large/,
    );
});

void test('support attach and governed icons require both clean evidence axes', async () => {
    const [support, releases, allergens] = await Promise.all([
        text('src/modules/admin-support/admin-support.service.ts'),
        text('src/modules/content-releases/content-releases.service.ts'),
        text('src/modules/allergen-intelligence/allergen-intelligence.service.ts'),
    ]);
    for (const source of [support, releases, allergens]) {
        assert.match(source, /kind='image_cdr'/);
        assert.match(source, /kind='malware_scan'/);
        assert.match(source, /status='succeeded'/);
    }
    assert.match(support, /moderation_state='hidden'/);
    assert.doesNotMatch(support, /Object storage and media scanner are not configured/);
});
