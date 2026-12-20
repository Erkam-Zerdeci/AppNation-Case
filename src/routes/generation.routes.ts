import {Router} from "express";
import {GenerationController} from "../controllers/generation.controller";
import {validate} from "../middleware/validation.middleware";
import {generationBodySchema} from "../controllers/schemas/generationBody.schema";
import {historyQuerySchema} from "../controllers/schemas/historyParam.schema";

export function createGenerationRoute(controller: GenerationController) : Router {

    const router = Router();

    router.post("/v1/generations", validate({body: generationBodySchema}), controller.generate);
    router.get("/v1/generations", validate({query: historyQuerySchema}), controller.getHistory);

    return router;
}