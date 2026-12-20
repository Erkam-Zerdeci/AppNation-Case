import express, {Express} from "express";
import cors from "cors";
import {createGenerationRoute} from "../routes/generation.routes";
import {AppContainer} from "./container";
import {authenticateMiddleware} from "../middleware/auth.middleware";
import {errorHandlerMiddleware} from "../middleware/errorHandler.middleware";

export function createApp(container: AppContainer): Express {
    const app = express();

    app.use(cors());
    app.use(express.json({ limit: '16kb' }))
    app.use(authenticateMiddleware);

    app.use(createGenerationRoute(container.controllers.generation));

    app.use(errorHandlerMiddleware);

    return app;
}