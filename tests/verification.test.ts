import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {startTestEnvironment, TestEnvironment} from "./helper/testEnvironment";
import {AppContainer, createContainer} from "../src/config/container";
import {createApp} from "../src/config/app";
import request from "supertest";
import {Express} from "express";
import {TestAiProvider} from "./helper/testAiProvider";

const TEST_USER_ID = "test-user-id";

describe("Test with Testcontainer", () => {
    let env: TestEnvironment;
    let container: AppContainer;
    let app: Express;

    const aiProvider = new TestAiProvider();
    const generateSpy = vi.spyOn(aiProvider, "generate");

    beforeAll(async () => {
        env = await startTestEnvironment();
        container = await createContainer({
            env: {
                PORT: 0,
                DATABASE_URL: env.databaseUrl,
                REDIS_URL: env.redisUrl
            },
            aiProvider: aiProvider
        });
        app = createApp(container);
    });

    beforeEach(async () => {
        await container.cacheService.clearAll();
        await container.prisma.userGeneration.deleteMany()
        generateSpy.mockClear();
    });

    afterAll(async () => {
        generateSpy.mockRestore()
        await container?.close();
        await env?.stop();
    });

    it("Same prompt, different format quota test", async () => {
        const testRequest = request(app)
            .post("/v1/generations")
            .set("x-user-id", TEST_USER_ID)
            .send({prompt: "merhaba"})

        const testFormattedRequest = request(app)
            .post("/v1/generations")
            .set("x-user-id", TEST_USER_ID)
            .send({prompt: "MERHABA"})

        const response = await Promise.resolve(testRequest);
        const formattedResponse = await Promise.resolve(testFormattedRequest);

        expect(response.status).toBe(201);
        expect(formattedResponse.status).toBe(201);

        expect(response.body.cached).toBe(false);
        expect(formattedResponse.body.cached).toBe(true);
        expect(generateSpy).toHaveBeenCalledTimes(1);
    });

    it("Send simultaneous different requests", async () => {

        const requestCount = 10;
        const requests = Array.from({length: requestCount}, (_, i) => request(app)
            .post("/v1/generations")
            .set("x-user-id", TEST_USER_ID)
            .send({prompt: `REQUEST: ${i}`}));

        const responses = await Promise.all(requests.map(request => Promise.resolve(request)));

        const successResponses = responses.filter((response) => response.status === 201);
        const quotaLimitedResponses = responses.filter((response) => response.status == 429);

        const dbRecords = await container.prisma.userGeneration.findMany({
            where: {
                userId: TEST_USER_ID
            }
        })

        expect(dbRecords.length).toBe(5);
        expect(successResponses.length).equals(requestCount > 5 ? 5 : requestCount);
        expect(quotaLimitedResponses.length).equals(requestCount > 5 ? requestCount - 5 : 0);
    })
});