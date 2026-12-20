export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;

    constructor(statusCode: number, code: string, message: string) {
        super(message);
        this.name = new.target.name;
        this.statusCode = statusCode;
        this.code = code;
    }
}

export class BadRequestError extends AppError {
    constructor(message: string) {
        super(400, 'BAD_REQUEST', message);
    }
}

export class ValidationError extends AppError {
    constructor(message: string) {
        super(400, 'VALIDATION_ERROR', message);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string) {
        super(401, 'UNAUTHORIZED', message);
    }
}

export class CacheFormatError extends AppError {
    constructor(message: string) {
        super(500, 'CACHE_FORMAT_ERROR', message);
    }
}

export class MalformedCursorError extends AppError {
    constructor(message: string) {
        super(400, 'MALFORMED_CURSOR', message);
    }
}

export class InternalServerError extends AppError {
    constructor(message: string) {
        super(500, 'INTERNAL_SERVER_ERROR', message);
    }
}

export class QuotaExceededError extends AppError {
    constructor(message?: string) {
        super(429, 'QUOTA_EXCEEDED', "quota_exceeded");
    }
}

export class GenerationError extends AppError {
    constructor(message: string) {
        super(502, 'GENERATION_ERROR', message);
    }
}

export class GenerationTimeoutError extends AppError {
    constructor(message?: string) {
        super(504, 'GENERATION_ERROR', message ?? "Generation timed out");
    }
}