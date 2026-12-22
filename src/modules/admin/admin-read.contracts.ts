import { z } from 'zod';

export const adminSectionSchema = z.enum([
    'overview',
    'queues',
    'users',
    'sanctions',
    'subscriptions',
    'families',
    'payments',
    'support',
    'catalog',
    'news',
    'audit',
    'rollback',
    'legal-requests',
    'operations',
    'errors',
    'metrics',
    'access',
]);
export type AdminSection = z.infer<typeof adminSectionSchema>;
const code = z
    .string()
    .trim()
    .regex(/^[A-Za-z][A-Za-z0-9_.:-]{0,99}$/);
const environment = z.enum(['development', 'test', 'production']);
const boundedRange = {
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
};
const validateRange = (value: { from?: string | undefined; to?: string | undefined }, context: z.RefinementCtx) => {
    if ((value.from === undefined) !== (value.to === undefined)) {
        context.addIssue({ code: 'custom', path: value.from ? ['to'] : ['from'], message: 'Укажите обе границы' });
        return;
    }
    if (!value.from || !value.to) return;
    const from = Date.parse(value.from);
    const to = Date.parse(value.to);
    if (from >= to)
        context.addIssue({ code: 'custom', path: ['to'], message: 'Конец диапазона должен быть позже начала' });
    if (to - from > 31 * 86_400_000)
        context.addIssue({ code: 'custom', path: ['to'], message: 'Диапазон не может превышать 31 день' });
};
export const adminSearchSchema = z
    .strictObject({
        queue: z.literal('recipes').optional(),
        query: z.string().trim().max(100).optional(),
        status: z.string().trim().max(64).optional(),
        ...boundedRange,
        action: code.optional(),
        actorId: z.uuid().optional(),
        requestId: z.uuid().optional(),
        environment: environment.optional(),
        kind: code.optional(),
        metric: code.optional(),
        cursor: z
            .string()
            .regex(/^[A-Za-z0-9_-]+$/)
            .max(1500)
            .optional(),
        limit: z.number().int().min(1).max(50).optional(),
    })
    .superRefine(validateRange);
export type AdminSearch = z.infer<typeof adminSearchSchema>;

export const adminMetricsSummaryInputSchema = z
    .strictObject({
        from: z.iso.datetime(),
        to: z.iso.datetime(),
        metric: code.optional(),
        environment: environment.optional(),
        limit: z.number().int().min(1).max(50).default(20),
    })
    .superRefine(validateRange);
export type AdminMetricsSummaryInput = z.infer<typeof adminMetricsSummaryInputSchema>;
const decimal = z.string().regex(/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/);
export const adminMetricsSummarySchema = z.strictObject({
    generatedAt: z.iso.datetime(),
    from: z.iso.datetime(),
    to: z.iso.datetime(),
    groups: z.array(
        z.strictObject({
            metric: code,
            unit: z.enum(['count', 'milliseconds']),
            environment,
            samples: z.number().int().nonnegative(),
            minimum: decimal,
            maximum: decimal,
            average: decimal,
            p50: decimal,
            p95: decimal,
        }),
    ),
});
export const adminRecordSchema = z.strictObject({
    id: z.string().uuid(),
    title: z.string(),
    status: z.string().nullable(),
    updatedAt: z.string().datetime().nullable(),
    version: z.string(),
    fields: z.array(z.strictObject({ key: z.string(), label: z.string(), value: z.string().nullable() })),
    related: z.array(z.strictObject({ label: z.string(), section: adminSectionSchema, id: z.string().uuid() })),
    actions: z.array(
        z.strictObject({ key: z.string(), label: z.string(), enabled: z.boolean(), reason: z.string().nullable() }),
    ),
});
export type AdminRecord = z.infer<typeof adminRecordSchema>;
export const adminPageSchema = z.strictObject({
    section: adminSectionSchema,
    availability: z.enum(['available', 'unavailable', 'requires_query']),
    reason: z.string().nullable(),
    items: z.array(adminRecordSchema),
    nextCursor: z.string().nullable(),
});
export const adminDetailSchema = z.strictObject({
    section: adminSectionSchema,
    item: adminRecordSchema,
    collections: z.array(z.strictObject({ key: z.string(), label: z.string() })),
});
export const adminRelatedSearchSchema = z.strictObject({
    cursor: z
        .string()
        .regex(/^[A-Za-z0-9_-]+$/)
        .max(1500)
        .optional(),
    limit: z.number().int().min(1).max(50).optional(),
});
export const adminRelatedPageSchema = z.strictObject({
    items: z.array(adminRecordSchema),
    nextCursor: z.string().nullable(),
});
export type AdminRelatedSearch = z.infer<typeof adminRelatedSearchSchema>;
