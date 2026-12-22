import assert from 'node:assert/strict';
import test from 'node:test';
import { BadRequestException } from '@nestjs/common';
import { PaymentWebhookController, type PaymentApplicationService } from '../src/modules/payments/public.js';

void test('payment webhook forwards the exact raw body once and returns a safe acknowledgement', async () => {
    const rawBody = Buffer.from('{"event":"paid"}');
    const calls: unknown[] = [];
    const service = {
        webhook: (request: unknown) => {
            calls.push(request);
            return Promise.resolve({});
        },
    } as unknown as PaymentApplicationService;
    const controller = new PaymentWebhookController(service);
    const result = await controller.receive({
        headers: { 'x-provider-signature': 'signed' },
        rawBody,
    } as never);
    assert.deepEqual(result, { accepted: true });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], {
        headers: { 'x-provider-signature': 'signed' },
        rawBody,
    });
});

void test('payment webhook fails closed when signature bytes are unavailable', async () => {
    const service = {
        webhook: () => Promise.reject(new Error('must not run')),
    } as unknown as PaymentApplicationService;
    const controller = new PaymentWebhookController(service);
    await assert.rejects(() => controller.receive({ headers: {} } as never), BadRequestException);
});
