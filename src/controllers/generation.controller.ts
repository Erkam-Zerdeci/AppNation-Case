import {Request, Response} from "express";
import {GenerationBody} from "./schemas/generationBody.schema";
import {GenerationService} from "../services/generation.service";
import {HistoryQuery} from "./schemas/historyParam.schema";

export class GenerationController {

    constructor(private readonly service: GenerationService) {
    }

    generate = async(
        req: Request<{}, unknown, GenerationBody>,
        res: Response) => {

        const body = res.locals.validated.body as GenerationBody;
        const response = await this.service.generate(body);
        res.status(201).send(response);
    }

    getHistory = async(
        req: Request,
        res: Response) => {
        const query = res.locals.validated.query as HistoryQuery
        res.json(await this.service.getHistory(query));
    }
}