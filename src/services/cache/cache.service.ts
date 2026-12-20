export interface CacheService {
    get<T>(key: string): Promise<T | null>
    set<T>(key: string, value: T, ttl?: number): Promise<void>
    exists(key: string): Promise<boolean>
    clearAll(): Promise<void>
    reserveQuota(key: string, dbCount: number, maxLimit: number, ttl: number): Promise<number>
    refundQuota(key: string): Promise<number>
}