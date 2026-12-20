import {z} from "zod";

export const generationBodySchema = z.object({
    prompt: z.string().trim().min(1).max(2000)
})

export type GenerationBody = z.infer<typeof generationBodySchema>;