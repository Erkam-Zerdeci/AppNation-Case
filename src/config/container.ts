import {AppEnv, loadEnv} from "./env";
import {PrismaClient} from "@prisma/client";
import {PrismaMariaDb} from "@prisma/adapter-mariadb";
import {GenerationController} from "../controllers/generation.controller";
import {GenerationService} from "../services/generation.service";
import {GenerationRepository} from "../repositories/generation.repository";
import {FakeAiService} from "../services/aiprovider/fakeAi.service";
import {createRedisClient} from "./cache/redisClient";
import {RedisCacheService} from "../services/cache/redisCache.service";
import {CacheService} from "../services/cache/cache.service";
import {AIProvider} from "../services/aiprovider/aiProvider.interface";

export interface AppContainer {
    prisma: PrismaClient;
    cacheService: CacheService;
    controllers: {
        generation: GenerationController
    }
    env: AppEnv;
    close: () => Promise<void>
}

export interface ContainerOptions {
    env?: AppEnv;
    aiProvider?: AIProvider;
}

export async function createContainer(options?: ContainerOptions): Promise<AppContainer> {
    const env = options?.env ?? loadEnv();

    const parsed = new URL(env.DATABASE_URL);
    const database = parsed.pathname.slice(1)
    const adapter = new PrismaMariaDb({
        host: parsed.hostname,
        port: Number(parsed.port),
        user: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
        database: database,
        timezone: "Z",
        sessionVariables: {
            time_zone: "+00:00",
        },
    });
    const prisma = new PrismaClient({adapter});

    const aiService = options?.aiProvider ?? new FakeAiService();

    const redisClient = createRedisClient(env.REDIS_URL);
    await redisClient.connect();

    const cacheService = new RedisCacheService(redisClient);

    const generationRepo = new GenerationRepository(prisma);
    const generationService = new GenerationService(generationRepo, aiService, cacheService);
    const generationController = new GenerationController(generationService);


    const close = async () => {
        await prisma.$disconnect();
        if (redisClient.isOpen)
            await redisClient.close();
    }

    return {
        prisma,
        cacheService,
        controllers: {
            generation: generationController
        },
        env,
        close
    }
}
