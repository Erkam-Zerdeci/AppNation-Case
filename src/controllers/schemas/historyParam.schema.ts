import {z} from "zod";

export const historyQuerySchema = z.object({
    limit: z.coerce.number().int().positive().min(1).max(100).default(20),
    cursor: z.string().min(1).optional()
});

export type HistoryQuery = z.infer<typeof historyQuerySchema>;