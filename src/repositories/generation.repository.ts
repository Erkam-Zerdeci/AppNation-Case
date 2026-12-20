import {Prisma, PrismaClient, UserGeneration} from "@prisma/client";
import {HistoryCursor} from "../services/generation.service";

export class GenerationRepository {
  constructor(private readonly prisma: PrismaClient) {}

    getUserHistory(limit: number, userId: string, cursor?: HistoryCursor): Promise<UserGeneration[]> {
        return this.prisma.userGeneration.findMany({
            where: {
                successful: true,
                userId: userId,
                ...(cursor && {
                    OR: [
                        {
                            createdAt: {lt: cursor.createdAt}
                        },
                        {
                            createdAt: cursor.createdAt,
                            id: {lt: cursor.id}
                        }
                    ]
                })
            },
            take: limit,
            orderBy: [
                {createdAt: 'desc'},
                {id: 'desc'}
            ]
        });
    }

    saveGeneration(generation: Prisma.UserGenerationCreateInput): Promise<UserGeneration> {
        return this.prisma.userGeneration.create({data: generation});
    }

    getDailyGenerationCount(userId: string, date: Date): Promise<number> {
        const startOfDay = new Date(
            Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0)
        );
        const endOfDay = new Date(
            Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0, 0)
        );

      return this.prisma.userGeneration.count({
          where: {
              userId: userId,
              createdAt: {
                  gte: startOfDay,
                  lt: endOfDay
              },
              isCachedResult: false,
              successful: true
          }
      })
    }
}