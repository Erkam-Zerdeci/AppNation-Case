import {createClient} from "redis";

export type RedisClient = ReturnType<typeof createRedisClient>;

export function createRedisClient(url: string) {
    const client = createClient({
        url,
        socket: {
            reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
        }
    })

    client.on("error", (err) =>
        console.error("[Redis] client error", err))

    return client;
}