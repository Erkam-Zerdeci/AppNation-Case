import "dotenv/config";
import {Prisma, PrismaClient} from "@prisma/client";
import {PrismaMariaDb} from "@prisma/adapter-mariadb";

const SEED_USER_ID = "seeded_user_id"
const BATCH_SIZE = 2000;
const SEED_DATA_COUNT = 100000;

function createPrismaClient(): PrismaClient {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error("DATABASE_URL is required");
    }

    const parsed = new URL(databaseUrl);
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
    return new PrismaClient({adapter});
}

function createRow(index: number, dayShift?: number): Prisma.UserGenerationCreateInput {

    const now = new Date();
    const date = dayShift != undefined ?
        new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dayShift, 0, 0,  index % 86_399)
        ) : now;

    return {
        userId: SEED_USER_ID,
        prompt: `Prompt ${index}`,
        result: `Result ${index}`,
        successful: true,
        isCachedResult: false,
        createdAt: date,
    }
}

//If wanted createdAt date can be shifted with dayShift parameter
async function seed(dayShiftAvailable: boolean) {

    let prisma: PrismaClient | undefined;
    try {
        prisma = createPrismaClient();

        for (let i = 0; i < SEED_DATA_COUNT; i += BATCH_SIZE) {
            const batchSize = Math.min(SEED_DATA_COUNT - i, BATCH_SIZE);
            const rows = new Array(batchSize);
            const dayShift = dayShiftAvailable ? i/BATCH_SIZE : undefined;
            for (let j = 0; j < batchSize; j++) {
                rows[j] = createRow(i + j, dayShift);
            }
            await prisma.userGeneration.createMany({data: rows});
        }

        console.log("Seeding complete");
    } finally {
        await prisma?.$disconnect();
    }
}

seed(true).catch((error) => {
    console.error(error);
    process.exit(1);
})