import "dotenv/config"
import {createApp} from "./config/app";
import {createContainer} from "./config/container";

async function bootstrap() {
    const container = await createContainer();
    const app = createApp(container);

    const server = app.listen(container.env.PORT, () => {
        console.log(`Server started on port ${container.env.PORT}`);
    })

    async function shutdown(signal: string) {
        server.close(async () => {
            await container.close();
            process.exit(0);
        });
    }

    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

bootstrap().catch((error) => {
    console.error(error);
    process.exit(1);
});