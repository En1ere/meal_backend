import {
    BadRequestException,
    Controller,
    HttpCode,
    Inject,
    Post,
    Req,
    ServiceUnavailableException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import {
    EMAIL_DELIVERY_PROVIDER,
    emailDeliveryTransition,
    type EmailDeliveryProvider,
    type EmailDeliveryState,
} from './delivery-provider.js';

@ApiTags('delivery-webhooks')
@Controller('delivery/email')
export class EmailWebhookController {
    constructor(
        @Inject(EMAIL_DELIVERY_PROVIDER) private readonly provider: EmailDeliveryProvider,
        private readonly database: DatabaseService,
    ) {}
    @Post('webhook')
    @HttpCode(202)
    async receive(@Req() req: FastifyRequest & { rawBody?: Buffer }) {
        if (!this.provider.status().configured)
            throw new ServiceUnavailableException('Email webhook adapter is not configured');
        if (!req.rawBody) throw new BadRequestException('Raw request body is required for signature verification');
        const headers = Object.fromEntries(Object.entries(req.headers).map(([key, value]) => [key, value]));
        const event = await this.provider.verifyWebhook({ headers, rawBody: req.rawBody });
        if (!this.database.db || !(await this.database.ready())) throw new ServiceUnavailableException();
        await this.database.transaction(async (tx) => {
            const current = (
                await sql<{
                    state: EmailDeliveryState;
                }>`select state from meal.notification_email_jobs where id=${event.deliveryId}::uuid for update`.execute(
                    tx,
                )
            ).rows[0];
            if (!current) throw new BadRequestException('Unknown delivery');
            const next = emailDeliveryTransition(current.state, event.state);
            await sql`insert into meal.notification_email_webhook_events(id,provider,provider_event_id,job_id,event_type,reason_code,occurred_at)
              values(${randomUUID()}::uuid,${event.provider},${event.eventId},${event.deliveryId}::uuid,${event.state},${event.reasonCode},${event.occurredAt}::timestamptz)
              on conflict(provider,provider_event_id) do nothing`.execute(tx);
            await sql`update meal.notification_email_jobs set state=${next},last_error_code=${event.reasonCode},completed_at=case when ${next} in ('bounced','complained','failed') then now() else completed_at end,updated_at=now(),version=version+1 where id=${event.deliveryId}::uuid`.execute(
                tx,
            );
        });
        return { accepted: true };
    }
}
