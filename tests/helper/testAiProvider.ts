import { AIProvider } from "../../src/services/aiprovider/aiProvider.interface";

export class TestAiProvider implements AIProvider {
    async generate(): Promise<string> {

        return "This is a fake AI response"
    }

}