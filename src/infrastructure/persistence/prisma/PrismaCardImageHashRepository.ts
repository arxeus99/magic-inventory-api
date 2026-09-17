import { PrismaClient } from "@prisma/client";
import { CardImageHashEntry, CardImageHashRepository } from "../../../domain/catalog/CardImageHashRepository";

export class PrismaCardImageHashRepository implements CardImageHashRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(cardId: string, hash: string): Promise<void> {
    await this.prisma.card.update({ where: { id: cardId }, data: { perceptualHash: hash } });
  }

  async listAll(): Promise<CardImageHashEntry[]> {
    const rows = await this.prisma.card.findMany({
      where: { perceptualHash: { not: null } },
      select: { id: true, perceptualHash: true },
    });
    return rows.map((r) => ({ cardId: r.id, hash: r.perceptualHash! }));
  }

  async listCardIdsMissingHash(limit = 200): Promise<string[]> {
    const rows = await this.prisma.card.findMany({
      where: { perceptualHash: null },
      select: { id: true },
      take: limit,
    });
    return rows.map((r) => r.id);
  }
}
