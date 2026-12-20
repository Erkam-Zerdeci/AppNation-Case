import { execSync } from "node:child_process";
import { MySqlContainer, StartedMySqlContainer } from "@testcontainers/mysql";
import { RedisContainer, StartedRedisContainer } from "@testcontainers/redis";

export interface TestEnvironment {
    databaseUrl: string;
    redisUrl: string;
    mysqlContainer: StartedMySqlContainer;
    redisContainer: StartedRedisContainer;
    stop: () => Promise<void>;
}

export async function startTestEnvironment(): Promise<TestEnvironment> {
    const [mysqlContainer, redisContainer] = await Promise.all([
        new MySqlContainer("mysql:8.0")
            .withDatabase("app_nation_test")
            .withUsername("test_user")
            .withUserPassword("test_password")
            .withCommand([
                "--default-time-zone=+00:00",
                "--default-authentication-plugin=mysql_native_password",
            ])
            .start(),
        new RedisContainer("redis:7-alpine").start(),
    ]);

    const databaseUrl = mysqlContainer.getConnectionUri();
    const redisUrl = redisContainer.getConnectionUrl();

    execSync("npx prisma migrate deploy --config prisma7.config.ts", {
        env: {
            ...process.env,
            DATABASE_URL: databaseUrl,
        },
        stdio: "inherit",
    });

    return {
        databaseUrl,
        redisUrl,
        mysqlContainer,
        redisContainer,
        stop: async () => {
            await Promise.all([mysqlContainer.stop(), redisContainer.stop()]);
        },
    };
}