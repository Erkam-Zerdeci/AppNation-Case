import {NextFunction, Request, Response,} from "express";
import {AppError} from "../error/AppError";

type ErrorBody = {
    error: string
}

export function errorHandlerMiddleware(err: Error, req: Request, res: Response, next: NextFunction): void {

    if (err instanceof AppError) {

        const errBody: ErrorBody = {
            error: err.message
        }

        res.status(err.statusCode).json(errBody)
        return;
    }

    next(err)
}