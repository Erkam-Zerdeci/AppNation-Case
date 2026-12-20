import {CacheService} from "./cache.service";
import {RedisClient} from "../../config/cache/redisClient";
import {CacheFormatError} from "../../error/AppError";
import {REFUND_QUOTA_LUA, RESERVE_QUOTA_LUA} from "../../util/redis.constants";

export class RedisCacheService implements CacheService {

    constructor(
        private readonly redis: RedisClient
    ) {}

    async get<T>(key: string): Promise<T | null> {
        const raw = await this.redis.get(key);

        if (!raw) return null;

        try {
            return raw ? JSON.parse(raw) as T : null;
        } catch (error) {
            throw new CacheFormatError("Failed to parse cache value");
        }
    }

    async set<T>(key: string, value: T, ttl?: number): Promise<void> {
        const serializedValue = JSON.stringify(value);

        if (ttl === undefined || ttl <= 0) return;

        await this.redis.set(key, serializedValue, {EX: ttl});
    }

    async exists(key: string): Promise<boolean> {
        return (await this.redis.exists(key)) === 1;
    }

    async clearAll(): Promise<void> {
        await this.redis.flushAll();
    }

    async reserveQuota(key: string, dbCount: number, maxLimit: number, ttl: number): Promise<number> {
        const result = await this.redis.eval(RESERVE_QUOTA_LUA, {
            keys: [key],
            arguments: [String(dbCount), String(maxLimit), String(ttl)]
        })

        return Number(result);
    }

    async refundQuota(key: string): Promise<number> {
        const result = await this.redis.eval(REFUND_QUOTA_LUA, {
            keys: [key]
        })
        return Number(result);
    }
}