import { z } from "zod";

const envSchema = z.object({
    PORT: z.coerce.number().int().min(0).max(65535).default(3000),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
})

export type AppEnv = z.infer<typeof envSchema>


export function loadEnv(source = process.env): AppEnv {
    const parsed = envSchema.safeParse(source);
    if (!parsed.success) {
        const formatted = parsed.error.issues
            .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
            .join('\n');
        throw new Error(`Invalid environment configuration:\n${formatted}`);
    }
    return parsed.data;
}