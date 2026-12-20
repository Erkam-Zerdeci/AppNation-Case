import {NextFunction, Request, Response} from "express";
import {z} from "zod";
import {ValidationError} from "../error/AppError";

export interface ValidationSchemas {
    body?: z.ZodType;
    query?: z.ZodType;
    params?: z.ZodType;
}

export function validate(schemas: ValidationSchemas) {
    return (req: Request, res: Response, next: NextFunction): void => {
        const validated: { body?: unknown; query?: unknown; params?: unknown } = {};
        const errors: Array<{ location: string; field: string; message: string }> = [];

        if (schemas.params) {
            const result = schemas.params.safeParse(req.params);
            if (!result.success) {
                for (const issue of result.error.issues) {
                    errors.push({
                        location: 'params',
                        field: issue.path.join('.') || 'params',
                        message: issue.message
                    });
                }
            } else {
                validated.params = result.data;
            }
        }

        if (schemas.query) {
            const result = schemas.query.safeParse(req.query);
            if (!result.success) {
                for (const issue of result.error.issues) {
                    errors.push({
                        location: 'query',
                        field: issue.path.join('.') || 'query',
                        message: issue.message
                    });
                }
            } else {
                validated.query = result.data;
            }
        }

        if (schemas.body) {
            const result = schemas.body.safeParse(req.body);
            if (!result.success) {
                for (const issue of result.error.issues) {
                    errors.push({
                        location: 'body',
                        field: issue.path.join('.') || 'body',
                        message: issue.message
                    });
                }
            } else {
                validated.body = result.data;
            }
        }

        if (errors.length > 0) {
            throw new ValidationError('Request validation failed');
        }

        res.locals.validated = validated;
        next();
    };
}