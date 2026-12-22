import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { dictionaryEntryPayloadSchema } from '../src/modules/content-releases/public.js';
import { recipeTagReferencesSchema } from '../src/modules/recipes/public.js';

const text = (path: string) => readFile(path, 'utf8');

void test('dictionary contract adds tags without weakening category and legacy dictionaries', () => {
    const base = {
        schemaVersion: 1,
        code: 'quick-meal',
        label: 'Быстро',
        description: null,
        icon: { assetId: null, fallbackKey: 'tag', alt: 'Быстро' },
        sortOrder: 10,
        enabled: true,
    };
    for (const dictionary of ['category', 'unit', 'allergen', 'tag'])
        assert.equal(dictionaryEntryPayloadSchema.safeParse({ ...base, dictionary }).success, true);
    assert.equal(dictionaryEntryPayloadSchema.safeParse({ ...base, dictionary: 'unknown' }).success, false);
});

void test('recipe tag reference is bounded metadata and does not change legacy recipe tag arrays', () => {
    assert.deepEqual(
        recipeTagReferencesSchema.parse({
            items: [
                {
                    code: 'quick-meal',
                    label: 'Быстро',
                    description: null,
                    icon: { assetId: null, fallbackKey: 'tag', alt: 'Быстро' },
                    sortOrder: 10,
                },
            ],
        }).items[0]?.code,
        'quick-meal',
    );
});

void test('schema v43 binds soft category retirement and a separate recipe-tag registry', async () => {
    const [migration, manifestText, grants, service, products] = await Promise.all([
        text('database/migrations/043_catalog_dictionary_materialization.sql'),
        text('database/manifest.json'),
        text('database/application-grants.sql'),
        text('src/modules/content-releases/content-releases.service.ts'),
        text('src/modules/products/products.service.ts'),
    ]);
    const manifest = JSON.parse(manifestText) as {
        domainTables: number;
        totalTables: number;
        foreignKeys: number;
        migrations: Array<{ version: number; file: string; sha256: string }>;
    };
    assert.deepEqual(
        manifest.migrations.find((entry) => entry.version === 43),
        {
            version: 43,
            file: '043_catalog_dictionary_materialization.sql',
            sha256: createHash('sha256').update(migration).digest('hex'),
        },
    );
    assert.deepEqual(
        { domainTables: manifest.domainTables, totalTables: manifest.totalTables, foreignKeys: manifest.foreignKeys },
        { domainTables: 231, totalTables: 236, foreignKeys: 533 },
    );
    assert.match(migration, /ALTER TABLE meal\.categories[\s\S]*enabled boolean NOT NULL DEFAULT true/);
    assert.match(migration, /CREATE TABLE meal\.recipe_tags/);
    assert.doesNotMatch(migration, /ALTER TABLE meal\.recipe_revisions|DELETE FROM meal\.categories/);
    assert.match(service, /value\.dictionary === 'category'/);
    assert.match(service, /value\.dictionary === 'tag'/);
    assert.match(service, /on conflict\(code\) do update/);
    assert.match(products, /where\('enabled', '=', true\)/);
    assert.match(grants, /GRANT INSERT ON meal\.categories TO meal_app/);
    assert.match(
        grants,
        /UPDATE\(name,description,icon_metadata,sort_order,enabled,published_release_id,updated_at,version\)/,
    );
    assert.doesNotMatch(grants, /DELETE ON meal\.(?:categories|recipe_tags)/);
});
