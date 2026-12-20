import {AIProvider} from "./aiProvider.interface";
import {GenerationError} from "../../error/AppError";

export class FakeAiService implements AIProvider {
    async generate(prompt: string, signal?: AbortSignal): Promise<string> {

        const waitTime = prompt.startsWith("timeout") ? 30000 :
            (prompt.startsWith("slow") ? 2000 : 300);

        const isError = prompt.startsWith("error")

        await new Promise<void>((resolve, reject) => {
            if (signal?.aborted) {
                reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
                return;
            }

            const timer = setTimeout(() => {
                signal?.removeEventListener("abort", onAbort);
                resolve();
            }, waitTime);

            const onAbort = () => {
                clearTimeout(timer);
                reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
            };

            signal?.addEventListener("abort", onAbort);
        })

        if (isError) throw new GenerationError("Fake AI error");

        return prompt;
    }
}
