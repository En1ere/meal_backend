import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { RouteConfig } from '@nestjs/platform-fastify';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { AdminSessionGuard } from '../admin-auth/public.js';
import type { Principal } from '../auth/public.js';
import { aiTemporarilyDisabled } from '../../shared/http/ai-disabled.js';
import { AdminAiService } from './admin-ai.service.js';

@ApiTags('admin-ai')
@ApiCookieAuth('meal_admin')
@UseGuards(AdminSessionGuard)
@Controller('admin/ai')
export class AdminAiController {
    constructor(private readonly ai: AdminAiService) {}

    private disabled() {
        void this.ai;
        return aiTemporarilyDisabled();
    }

    @Get()
    @RouteConfig({ rateLimit: { max: 12, timeWindow: '1 minute' } })
    @ApiOperation({ summary: 'Read-only AI provider, policy, entitlement and aggregate usage control plane' })
    read(@Req() request: FastifyRequest & { principal: Principal }) {
        void request;
        return this.disabled();
    }
}
