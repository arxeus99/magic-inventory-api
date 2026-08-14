import { PrismaClient, PriceSnapshot as PrismaSnapshotRow } from "@prisma/client";
import { Money } from "../../../domain/pricing/Money";
import { PriceSnapshot } from "../../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../../domain/pricing/PriceSnapshotRepository";

function toDomain(row: PrismaSnapshotRow): PriceSnapshot {
  return PriceSnapshot.create({
    id: row.id,
    cardId: row.cardId,
    date: row.date,
    usd: Money.fromDecimal(row.usd ? Number(row.usd) : null, "USD"),
    usdFoil: Money.fromDecimal(row.usdFoil ? Number(row.usdFoil) : null, "USD"),
    eur: Money.fromDecimal(row.eur ? Number(row.eur) : null, "EUR"),
    eurFoil: Money.fromDecimal(row.eurFoil ? Number(row.eurFoil) : null, "EUR"),
    tix: Money.fromDecimal(row.tix ? Number(row.tix) : null, "TIX"),
  });
}

function normalizeDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export class PrismaPriceSnapshotRepository implements PriceSnapshotRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(snapshot: PriceSnapshot): Promise<void> {
    const day = normalizeDay(snapshot.date);
    await this.prisma.priceSnapshot.upsert({
      where: { cardId_date: { cardId: snapshot.cardId, date: day } },
      create: {
        cardId: snapshot.cardId,
        date: day,
        usd: snapshot.usd?.amount ?? null,
        usdFoil: snapshot.usdFoil?.amount ?? null,
        eur: snapshot.eur?.amount ?? null,
        eurFoil: snapshot.eurFoil?.amount ?? null,
        tix: snapshot.tix?.amount ?? null,
      },
      update: {
        usd: snapshot.usd?.amount ?? null,
        usdFoil: snapshot.usdFoil?.amount ?? null,
        eur: snapshot.eur?.amount ?? null,
        eurFoil: snapshot.eurFoil?.amount ?? null,
        tix: snapshot.tix?.amount ?? null,
      },
    });
  }

  async saveMany(snapshots: PriceSnapshot[]): Promise<void> {
    for (const snapshot of snapshots) {
      await this.save(snapshot);
    }
  }

  async findLatestByCardId(cardId: string): Promise<PriceSnapshot | null> {
    const row = await this.prisma.priceSnapshot.findFirst({
      where: { cardId },
      orderBy: { date: "desc" },
    });
    return row ? toDomain(row) : null;
  }

  async findLatestByCardIds(cardIds: string[]): Promise<Map<string, PriceSnapshot>> {
    if (cardIds.length === 0) return new Map();
    const rows = await this.prisma.priceSnapshot.findMany({
      where: { cardId: { in: cardIds } },
      orderBy: { date: "desc" },
    });
    const result = new Map<string, PriceSnapshot>();
    for (const row of rows) {
      if (!result.has(row.cardId)) {
        result.set(row.cardId, toDomain(row));
      }
    }
    return result;
  }

  async findHistory(cardId: string, fromDate: Date, toDate: Date): Promise<PriceSnapshot[]> {
    const rows = await this.prisma.priceSnapshot.findMany({
      where: { cardId, date: { gte: normalizeDay(fromDate), lte: normalizeDay(toDate) } },
      orderBy: { date: "asc" },
    });
    return rows.map(toDomain);
  }
}
