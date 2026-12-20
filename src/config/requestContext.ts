import { AsyncLocalStorage} from "node:async_hooks";

export type RequestContext = {
    userId: string;
}

const requestContext = new AsyncLocalStorage<RequestContext>();

export function runRequestContext<T>(ctx: RequestContext, callback: () => T): T {
    return requestContext.run(ctx, callback);
}

export function getRequestContext(): RequestContext | undefined {
    return requestContext.getStore();
}

export function getUserId(): string {
    return getRequestContext()?.userId ?? "";
}