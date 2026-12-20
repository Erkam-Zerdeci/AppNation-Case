import {GenerationRepository} from "../repositories/generation.repository";
import {AIProvider} from "./aiprovider/aiProvider.interface";
import {GenerationBody} from "../controllers/schemas/generationBody.schema";
import {CacheService} from "./cache/cache.service";
import {
    CacheFormatError,
    GenerationError,
    GenerationTimeoutError,
    InternalServerError, MalformedCursorError,
    QuotaExceededError
} from "../error/AppError";
import {getUserId} from "../config/requestContext";
import {UserGeneration} from "@prisma/client";
import {HistoryQuery} from "../controllers/schemas/historyParam.schema";
import {getSecondsUntilUtcMidnight} from "../util/util";
import {
    DAILY_QUOTA,
    DEFAULT_CACHE_EXPIRATION,
    GENERATION_CACHE_PREFIX,
    QUOTA_CACHE_PREFIX
} from "../util/generation.constants";

export type GenerationResponse = {
    id: number;
    prompt: string;
    result: string;
    cached: boolean;
    createdAt: Date;
}

export type HistoryCursor = {
    createdAt: Date;
    id: number;
};

export type HistoryResponse = {
    items: GenerationResponse[];
    nextCursor?: string;
};

export class GenerationService {
    constructor(private readonly repository: GenerationRepository,
                private readonly aiProvider: AIProvider,
                private readonly cacheService: CacheService) {
    }

    async getHistory(query: HistoryQuery): Promise<HistoryResponse> {

        const cursor = query.cursor ? this.decodeHistoryCursor(query.cursor) : undefined;

        const historyEntries = await this.repository.getUserHistory(query.limit, getUserId(), cursor);

        return {
            items: historyEntries.map((generation) => ({
                id: generation.id,
                prompt: generation.prompt,
                result: generation.result,
                cached: generation.isCachedResult,
                createdAt: generation.createdAt,
            })),
            nextCursor: historyEntries.length > 0 && historyEntries.length === query.limit ?
                this.encodeHistoryCursor(historyEntries[historyEntries.length - 1]) : undefined
        };
    };

    async generate(generationReq: GenerationBody): Promise<GenerationResponse> {

        const normalizedPrompt = this.normalizePrompt(generationReq.prompt)

        const cacheResponse = await this.getCachedValue(`${GENERATION_CACHE_PREFIX}${normalizedPrompt}`)
        const isCachedResponse = cacheResponse != null

        if (!isCachedResponse && !await this.reserveQuota()) {
            throw new QuotaExceededError();
        }

        const generation = isCachedResponse ? cacheResponse :
            await this.callAiService(normalizedPrompt);

        try {
            const generatedResponse: UserGeneration = await this.repository.saveGeneration({
                userId: getUserId(),
                prompt: generationReq.prompt,
                result: generation,
                isCachedResult: isCachedResponse,
                successful: true,
            });

            await this.writeCache(`${GENERATION_CACHE_PREFIX}${normalizedPrompt}`, generation);

            return {
                id: generatedResponse.id,
                prompt: generationReq.prompt,
                result: generatedResponse.result,
                cached: generatedResponse.isCachedResult,
                createdAt: generatedResponse.createdAt,
            };

        } catch (_) {
            if (!isCachedResponse) await this.refundQuota();
            throw new InternalServerError("Failed to write db");
        }
    }

    private normalizePrompt(value: string): string {
        return value.trim().toLowerCase().replace(/\s+/g, " ");
    }

    private async reserveQuota(): Promise<boolean> {
        const now = new Date();

        const key = this.getQuotaKey(getUserId(), now);

        try {
            const quota = await this.cacheService
                .reserveQuota(key, -1, DAILY_QUOTA, getSecondsUntilUtcMidnight())

            if (quota === -2) {
                const dbCount = await this.repository.getDailyGenerationCount(getUserId(), now);
                return await this.cacheService.reserveQuota(key, dbCount, DAILY_QUOTA, getSecondsUntilUtcMidnight()) > 0;
            } else {
                return quota > 0;
            }
        } catch (error) {
            console.error("Failed to reserve quota on reddis", error)
            return await this.repository.getDailyGenerationCount(getUserId(), now) < DAILY_QUOTA;
        }
    }

    private async callAiService(prompt: string): Promise<string> {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(new GenerationTimeoutError()), 3000);

        try {
            return await this.aiProvider.generate(prompt, controller.signal);
        } catch (error) {
            await this.refundQuota()
            await this.repository.saveGeneration({
                userId: getUserId(),
                prompt: prompt,
                result: '',
                isCachedResult: false,
                successful: false,
            });

            if (error instanceof GenerationTimeoutError) {
                throw error;
            } else {
                throw new GenerationError("Failed to generate response")
            }
        } finally {
            clearTimeout(timeoutId);
        }
    }

    private async refundQuota(): Promise<void> {
        const now = new Date();

        try {
            await this.cacheService.refundQuota(this.getQuotaKey(getUserId(), now));
        } catch (error) {
            console.log("Error refunding quota:", error);
        }
    }

    private getQuotaKey(userId: string, date: Date): string {
        const utcDate = date.toISOString().slice(0, 10);
        return `${QUOTA_CACHE_PREFIX}${userId}:${utcDate}:`
    }

    private async getCachedValue(key: string): Promise<string | null> {
        try {
            return await this.cacheService.get<string>(key);
        } catch (error) {
            if (error instanceof CacheFormatError) {
                console.log("Error formatting cached value:", error);
            }
            return null;
        }
    }

    private async writeCache(key: string, value: string) {
        try {
            await this.cacheService.set(key, value, DEFAULT_CACHE_EXPIRATION);
        } catch (error) {
            console.log("Error writing cache:", error);
        }
    }

    private encodeHistoryCursor(cursor: HistoryCursor): string {
        const body = JSON.stringify({
            createdAt: cursor.createdAt.toISOString(),
            id: cursor.id,
        })
        return Buffer.from(body, "utf-8").toString("base64url");
    }

    private decodeHistoryCursor(cursor: string): HistoryCursor {
        try {
            const body = Buffer.from(cursor, "base64url").toString("utf-8");
            return JSON.parse(body) as HistoryCursor;
        } catch (error) {
            console.log("Error decoding cached cursor:", error);
            throw new MalformedCursorError("Malformed cursor");
        }
    }
}