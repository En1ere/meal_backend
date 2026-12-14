import { Body, Controller, Get, HttpCode, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiCookieAuth, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { UserSessionGuard } from '../auth/auth.http.js';
import type { Principal } from '../auth/auth.service.js';
import { aiTemporarilyDisabled } from '../../shared/http/ai-disabled.js';
import {
    aiContinueRequestSchema,
    aiHistoryArchiveSchema,
    aiTransferDecisionSchema,
    aiTransferRequestSchema,
    aiPreviewRequestSchema,
    aiPurchaseRequestSchema,
    aiRunRequestSchema,
} from './ai.contracts.js';
import { AiService } from './ai.service.js';
type Request = FastifyRequest & { principal: Principal };
type Schema = Extract<NonNullable<Parameters<typeof ApiBody>[0]>, { schema: unknown }>['schema'];
const body = (value: z.ZodType) => z.toJSONSchema(value, { io: 'input', target: 'openapi-3.0' }) as Schema;
@ApiTags('ai')
@ApiCookieAuth('meal_user')
@UseGuards(UserSessionGuard)
@Controller('ai')
export class AiController {
    constructor(private readonly service: AiService) {}
    private disabled() {
        void this.service;
        return aiTemporarilyDisabled();
    }
    @Get('capabilities') capabilities(@Req() req: Request) {
        void req;
        return this.disabled();
    }
    @Get('balance') balance(@Req() req: Request) {
        void req;
        return this.disabled();
    }
    @Get('history')
    @ApiQuery({ name: 'archived', required: false, enum: ['active', 'archived', 'all'] })
    @ApiQuery({ name: 'limit', required: false, schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } })
    @ApiQuery({ name: 'cursor', required: false, schema: { type: 'string', maxLength: 2000 } })
    history(@Req() req: Request, @Query() query: unknown) {
        void req;
        void query;
        return this.disabled();
    }
    @Put('history/:id/archive')
    @HttpCode(200)
    @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
    @ApiBody({ schema: body(aiHistoryArchiveSchema) })
    archiveHistory(@Req() req: Request, @Param('id') id: string, @Body() input: unknown) {
        void req;
        void id;
        void input;
        return this.disabled();
    }
    @Get('family-sharing') familySharing(@Req() req: Request) {
        void req;
        return this.disabled();
    }
    @Post('transfers') @HttpCode(200) @ApiBody({ schema: body(aiTransferRequestSchema) }) requestTransfer(
        @Req() req: Request,
        @Body() input: unknown,
    ) {
        void req;
        void input;
        return this.disabled();
    }
    @Post('transfers/:id/decision')
    @HttpCode(200)
    @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
    @ApiBody({ schema: body(aiTransferDecisionSchema) })
    decideTransfer(@Req() req: Request, @Param('id') id: string, @Body() input: unknown) {
        void req;
        void id;
        void input;
        return this.disabled();
    }
    @Get('tasks/:id') @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } }) task(
        @Req() req: Request,
        @Param('id') id: string,
    ) {
        void req;
        void id;
        return this.disabled();
    }
    @Get('operations/:id') @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } }) operation(
        @Req() req: Request,
        @Param('id') id: string,
    ) {
        void req;
        void id;
        return this.disabled();
    }
    @Post('operations') @HttpCode(202) @ApiBody({ schema: body(aiRunRequestSchema) }) enqueue(
        @Req() req: Request,
        @Body() input: unknown,
    ) {
        void req;
        void input;
        return this.disabled();
    }
    @Post('preview') @HttpCode(200) @ApiBody({ schema: body(aiPreviewRequestSchema) }) preview(
        @Req() req: Request,
        @Body() input: unknown,
    ) {
        void req;
        void input;
        return this.disabled();
    }
    @Post('run') @HttpCode(200) @ApiBody({ schema: body(aiRunRequestSchema) }) run(
        @Req() req: Request,
        @Body() input: unknown,
    ) {
        void req;
        void input;
        return this.disabled();
    }
    @Post('tasks/:id/messages')
    @HttpCode(200)
    @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
    @ApiBody({ schema: body(aiContinueRequestSchema) })
    continueTask(@Req() req: Request, @Param('id') id: string, @Body() input: unknown) {
        void req;
        void id;
        void input;
        return this.disabled();
    }
    @Post('tasks/:id/operations')
    @HttpCode(202)
    @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
    @ApiBody({ schema: body(aiContinueRequestSchema) })
    enqueueContinuation(@Req() req: Request, @Param('id') id: string, @Body() input: unknown) {
        void req;
        void id;
        void input;
        return this.disabled();
    }
    @Post('package/purchase') @HttpCode(200) @ApiBody({ schema: body(aiPurchaseRequestSchema) }) purchase() {
        return this.disabled();
    }
}
