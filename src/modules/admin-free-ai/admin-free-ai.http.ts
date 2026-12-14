import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiCookieAuth, ApiParam, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AdminSessionGuard } from '../admin-auth/public.js';
import type { Principal } from '../auth/auth.service.js';
import { aiTemporarilyDisabled } from '../../shared/http/ai-disabled.js';
import { adminFreeAiGrantSchema } from './admin-free-ai.contracts.js';
import { AdminFreeAiService } from './admin-free-ai.service.js';

type Request = FastifyRequest & { principal: Principal };
type Schema = Extract<NonNullable<Parameters<typeof ApiBody>[0]>, { schema: unknown }>['schema'];
@ApiTags('admin-free-ai')
@ApiCookieAuth('meal_admin')
@UseGuards(AdminSessionGuard)
@Controller('admin/free-ai/users')
export class AdminFreeAiController {
    constructor(private readonly service: AdminFreeAiService) {}

    private disabled() {
        void this.service;
        return aiTemporarilyDisabled();
    }

    @Get(':id')
    @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
    view(@Param('id') id: string) {
        void id;
        return this.disabled();
    }

    @Post(':id/grants')
    @HttpCode(200)
    @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
    @ApiBody({ schema: z.toJSONSchema(adminFreeAiGrantSchema, { io: 'input', target: 'openapi-3.0' }) as Schema })
    grant(@Param('id') id: string, @Body() body: unknown, @Req() req: Request) {
        void id;
        void body;
        void req;
        return this.disabled();
    }
}
