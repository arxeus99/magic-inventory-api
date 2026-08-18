import {
  PreconDeck as PrismaPreconDeckRow,
  PreconDeckCard as PrismaPreconDeckCardRow,
  PrismaClient,
} from "@prisma/client";
import { PreconDeck, PreconDeckCardRef } from "../../../domain/precon/PreconDeck";
import { PreconDeckIndexEntry, PreconDeckRepository } from "../../../domain/precon/PreconDeckRepository";

type RowWithCards = PrismaPreconDeckRow & { cards: PrismaPreconDeckCardRow[] };

function toDomain(row: RowWithCards): PreconDeck {
  return PreconDeck.create({
    id: row.id,
    mtgjsonCode: row.mtgjsonCode,
    name: row.name,
    setCode: row.setCode,
    releaseDate: row.releaseDate,
    cards: row.cards.map((c) => ({
      scryfallId: c.scryfallId,
      name: c.name,
      quantity: c.quantity,
      isCommander: c.isCommander,
    })),
  });
}

export class PrismaPreconDeckRepository implements PreconDeckRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async isEmpty(): Promise<boolean> {
    const count = await this.prisma.preconDeck.count();
    return count === 0;
  }

  async upsertIndex(entries: PreconDeckIndexEntry[]): Promise<void> {
    for (const entry of entries) {
      await this.prisma.preconDeck.upsert({
        where: { mtgjsonCode: entry.mtgjsonCode },
        create: {
          mtgjsonCode: entry.mtgjsonCode,
          name: entry.name,
          setCode: entry.setCode,
          releaseDate: entry.releaseDate,
        },
        update: {
          name: entry.name,
          setCode: entry.setCode,
          releaseDate: entry.releaseDate,
        },
      });
    }
  }

  async search(query: string, limit = 20): Promise<PreconDeck[]> {
    const rows = await this.prisma.preconDeck.findMany({
      where: { name: { contains: query, mode: "insensitive" } },
      include: { cards: false },
      take: limit,
      orderBy: { name: "asc" },
    });
    return rows.map((row) => toDomain({ ...row, cards: [] }));
  }

  async findById(id: string): Promise<PreconDeck | null> {
    const row = await this.prisma.preconDeck.findUnique({ where: { id }, include: { cards: true } });
    return row ? toDomain(row) : null;
  }

  async saveCards(id: string, cards: PreconDeckCardRef[]): Promise<PreconDeck> {
    await this.prisma.$transaction([
      this.prisma.preconDeckCard.deleteMany({ where: { preconDeckId: id } }),
      this.prisma.preconDeckCard.createMany({
        data: cards.map((c) => ({
          preconDeckId: id,
          scryfallId: c.scryfallId,
          name: c.name,
          quantity: c.quantity,
          isCommander: c.isCommander,
        })),
      }),
    ]);
    const row = await this.prisma.preconDeck.findUniqueOrThrow({ where: { id }, include: { cards: true } });
    return toDomain(row);
  }
}
