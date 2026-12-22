import { BadRequestException, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { PaymentApplicationService } from './payment-application.js';

@ApiTags('payment-webhooks')
@Controller('delivery/payment')
export class PaymentWebhookController {
    constructor(private readonly payments: PaymentApplicationService) {}

    @Post('webhook')
    @HttpCode(202)
    @ApiResponse({ status: 202, schema: { type: 'object', properties: { accepted: { type: 'boolean' } } } })
    async receive(@Req() request: FastifyRequest & { rawBody?: Buffer }) {
        if (!request.rawBody) throw new BadRequestException('Raw request body is required for signature verification');
        await this.payments.webhook({ headers: request.headers, rawBody: request.rawBody });
        return { accepted: true as const };
    }
}
