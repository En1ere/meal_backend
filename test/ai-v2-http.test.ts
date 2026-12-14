import assert from 'node:assert/strict';
import { UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createApp } from '../src/app/create-app.js';
import { readConfig } from '../src/app/config.js';
import { AuthService } from '../src/modules/auth/public.js';
import { AdminAiController, type AdminAiService } from '../src/modules/admin-ai/public.js';
import { AdminFreeAiController, type AdminFreeAiService } from '../src/modules/admin-free-ai/public.js';
import { AiAppealsController, type AiAppealsService } from '../src/modules/ai-appeals/public.js';
import { AiController, type AiService } from '../src/modules/ai/public.js';
import { AiV2Controller, type AiV2OrchestratorService } from '../src/modules/ai-meal-plan/public.js';
import { AiTemporarilyDisabledException } from '../src/shared/http/ai-disabled.js';
import { errorEnvelopeSchema } from '../src/shared/http/openapi-responses.js';

type Operation = {
    operationId?: string;
    requestBody?: { content?: { 'application/json'?: { schema?: unknown } } };
    responses?: Record<string, unknown>;
};
type Document = {
    info: { version: string };
    paths: Record<string, { get?: Operation; post?: Operation }>;
};

const document = JSON.parse(await readFile('contracts/openapi.json', 'utf8')) as Document;

void test('public AI v2 exposes only the ready backend meal-plan route', () => {
    assert.equal(document.info.version, '0.0.73');
    const preview = document.paths['/api/v1/ai/v2/preview']?.post;
    const run = document.paths['/api/v1/ai/v2/run']?.post;
    const operation = document.paths['/api/v1/ai/v2/operations/{id}']?.get;
    assert.equal(preview?.operationId, 'AiV2Controller_preview');
    assert.equal(run?.operationId, 'AiV2Controller_run');
    assert.equal(operation?.operationId, 'AiV2Controller_operation');
    assert.ok(document.paths['/api/v1/ai/preview']?.post, 'legacy preview remains available');

    const request = JSON.stringify(preview?.requestBody);
    assert.match(request, /shopping_list_generation/u);
    assert.match(request, /from_meal_plan/u);
    assert.match(request, /mealPlanId/u);
    assert.doesNotMatch(request, /provider|model|prompt/u);

    const runRequest = JSON.stringify(run?.requestBody);
    assert.match(runRequest, /previewId/u);
    assert.match(runRequest, /idempotencyKey/u);
    assert.doesNotMatch(runRequest, /provider|model|familyReserve/u);
});

void test('public AI v2 responses omit internal provider and financial mechanics', () => {
    for (const operation of [
        document.paths['/api/v1/ai/v2/run']?.post,
        document.paths['/api/v1/ai/v2/operations/{id}']?.get,
    ]) {
        const response = JSON.stringify(operation?.responses?.['200']);
        assert.match(response, /shopping_list_generation/u);
        assert.match(response, /warningCodes/u);
        assert.doesNotMatch(response, /providerCostState|financialState|providerProfile|requestedModel/u);
    }
    const previewResponse = JSON.stringify(document.paths['/api/v1/ai/v2/preview']?.post?.responses?.['200']);
    assert.match(previewResponse, /ai-task-policy-v4/u);
    assert.doesNotMatch(previewResponse, /sources|provider|model/u);
});

void test('public AI v2 is protected by the user session boundary', async () => {
    const config = readConfig({
        NODE_ENV: 'test',
        LOG_LEVEL: 'silent',
        SECURITY_KEY: randomBytes(32).toString('base64'),
    });
    const app = await createApp(config);
    try {
        app.get(AuthService).principal = () => Promise.reject(new UnauthorizedException());
        const csrf = await app.inject({ method: 'GET', url: '/api/v1/auth/csrf' });
        const cookie = csrf.cookies.map((item) => `${item.name}=${item.value}`).join('; ');
        const response = await app.inject({
            method: 'POST',
            url: '/api/v1/ai/v2/preview',
            headers: {
                origin: config.FRONTEND_ORIGIN,
                cookie,
                'x-csrf-token': csrf.json<{ data: { token: string } }>().data.token,
            },
            payload: {
                task: 'shopping_list_generation',
                mode: 'from_meal_plan',
                input: {
                    mealPlanId: '018f47a0-34a7-7b8d-9c10-111111111111',
                    version: 1,
                    selection: {
                        scope: 'private',
                        view: 'week',
                        date: '2026-11-10',
                        timezone: 'Asia/Yekaterinburg',
                    },
                },
            },
        });
        assert.equal(response.statusCode, 401);
        assert.equal(errorEnvelopeSchema.safeParse(response.json<unknown>()).success, true);
    } finally {
        await app.close();
    }
});

void test('public AI controllers fail closed while AI is temporarily disabled', async () => {
    const config = readConfig({
        NODE_ENV: 'test',
        LOG_LEVEL: 'silent',
        SECURITY_KEY: randomBytes(32).toString('base64'),
    });
    const app = await createApp(config);
    try {
        app.get(AuthService).principal = () =>
            Promise.resolve({
                id: '00000000-0000-4000-8000-000000000001',
                sessionId: '00000000-0000-4000-8000-000000000002',
                context: 'user',
                displayName: 'Test',
                expiresAt: '2099-01-01T00:00:00.000Z',
            });
        const csrf = await app.inject({ method: 'GET', url: '/api/v1/auth/csrf' });
        const cookie = `${csrf.cookies.map((item) => `${item.name}=${item.value}`).join('; ')}; meal_user=fixture`;
        const headers = {
            origin: config.FRONTEND_ORIGIN,
            cookie,
            'x-csrf-token': csrf.json<{ data: { token: string } }>().data.token,
        };

        const responses = await Promise.all([
            app.inject({ method: 'GET', url: '/api/v1/ai/capabilities', headers }),
            app.inject({ method: 'GET', url: '/api/v1/ai/appeals', headers }),
            app.inject({ method: 'POST', url: '/api/v1/ai/v2/preview', headers, payload: {} }),
        ]);
        for (const response of responses) {
            assert.equal(response.statusCode, 503, response.body);
            assert.equal(response.json<{ error: { code: string } }>().error.code, 'AI_TEMPORARILY_DISABLED');
            assert.equal(errorEnvelopeSchema.safeParse(response.json<unknown>()).success, true);
        }
    } finally {
        await app.close();
    }
});

void test('every disabled AI controller method stops before touching its service', () => {
    const poison = <T extends object>() =>
        new Proxy({} as T, {
            get() {
                throw new Error('disabled controller touched its service');
            },
        });
    const request = {} as never;
    const ai = new AiController(poison<AiService>());
    const v2 = new AiV2Controller(poison<AiV2OrchestratorService>());
    const appeals = new AiAppealsController(poison<AiAppealsService>());
    const adminAi = new AdminAiController(poison<AdminAiService>());
    const adminFreeAi = new AdminFreeAiController(poison<AdminFreeAiService>());
    const calls = [
        () => ai.capabilities(request),
        () => ai.balance(request),
        () => ai.history(request, {}),
        () => ai.archiveHistory(request, '00000000-0000-4000-8000-000000000001', {}),
        () => ai.familySharing(request),
        () => ai.requestTransfer(request, {}),
        () => ai.decideTransfer(request, '00000000-0000-4000-8000-000000000001', {}),
        () => ai.task(request, '00000000-0000-4000-8000-000000000001'),
        () => ai.operation(request, '00000000-0000-4000-8000-000000000001'),
        () => ai.enqueue(request, {}),
        () => ai.preview(request, {}),
        () => ai.run(request, {}),
        () => ai.continueTask(request, '00000000-0000-4000-8000-000000000001', {}),
        () => ai.enqueueContinuation(request, '00000000-0000-4000-8000-000000000001', {}),
        () => ai.purchase(),
        () => v2.preview(request, {}),
        () => v2.run(request, {}),
        () => v2.operation(request, '00000000-0000-4000-8000-000000000001'),
        () => appeals.list(request),
        () => appeals.create(request, {}),
        () => appeals.detail(request, '00000000-0000-4000-8000-000000000001'),
        () => adminAi.read(request),
        () => adminFreeAi.view('00000000-0000-4000-8000-000000000001'),
        () => adminFreeAi.grant('00000000-0000-4000-8000-000000000001', {}, request),
    ];

    for (const call of calls) assert.throws(call, AiTemporarilyDisabledException);
});
