import {NextFunction, Request, Response} from "express";
import {runRequestContext} from "../config/requestContext";
import {UnauthorizedError} from "../error/AppError";

export const USER_HEADER = "X-User-Id"

export function authenticateMiddleware(req: Request, _res: Response, next: NextFunction): void {
    const userId = req.header(USER_HEADER)?.trim();

    if (userId && userId.length > 0) {
        runRequestContext({userId}, next);
    } else {
        throw new UnauthorizedError("User not authenticated");
    }
}