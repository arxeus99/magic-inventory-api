import { InventoryItem as PrismaItemRow, Prisma, PrismaClient } from "@prisma/client";
import { primaryTypePriority } from "../../../domain/catalog/CardType";
import { CardCondition, isCardCondition } from "../../../domain/inventory/CardCondition";
import { InventoryItem } from "../../../domain/inventory/InventoryItem";
import {
  InventoryListFilter,
  InventoryRepository,
  InventorySetSummary,
  InventorySortField,
} from "../../../domain/inventory/InventoryRepository";
import { Money } from "../../../domain/pricing/Money";

type ItemWithCard = Prisma.InventoryItemGetPayload<{ include: { card: true } }>;

function compareSecondary(a: ItemWithCard, b: ItemWithCard, sortBy: InventorySortField): number {
  switch (sortBy) {
    case "name":
      return a.card.name.localeCompare(b.card.name);
    case "color":
      return (a.card.colors[0] ?? "Z").localeCompare(b.card.colors[0] ?? "Z");
    case "rarity":
      return a.card.rarity.localeCompare(b.card.rarity);
    case "setCode":
      return a.card.setCode.localeCompare(b.card.setCode);
    case "createdAt":
    default:
      return a.createdAt.getTime() - b.createdAt.getTime();
  }
}

function buildWhere(filter: InventoryListFilter): Prisma.InventoryItemWhereInput {
  const cardWhere: Prisma.CardWhereInput = {};
  if (filter.name) cardWhere.name = { contains: filter.name, mode: "insensitive" };
  if (filter.rarity) cardWhere.rarity = filter.rarity;
  if (filter.setCode) cardWhere.setCode = filter.setCode.toLowerCase();
  if (filter.colors?.length) cardWhere.colors = { hasSome: filter.colors };
  return { userId: filter.userId, ...(Object.keys(cardWhere).length ? { card: cardWhere } : {}) };
}

function toDomain(row: PrismaItemRow): InventoryItem {
  if (!isCardCondition(row.condition)) {
    throw new Error(`Condición inválida en base de datos para ítem ${row.id}: ${row.condition}`);
  }
  return InventoryItem.create({
    id: row.id,
    userId: row.userId,
    cardId: row.cardId,
    quantity: row.quantity,
    foil: row.foil,
    condition: row.condition,
    language: row.language,
    notes: row.notes,
    acquiredAt: row.acquiredAt,
    acquiredPriceUsd: Money.fromDecimal(row.acquiredPriceUsd ? Number(row.acquiredPriceUsd) : null, "USD"),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export class PrismaInventoryRepository implements InventoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<InventoryItem | null> {
    const row = await this.prisma.inventoryItem.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findMatching(
    userId: string,
    cardId: string,
    foil: boolean,
    condition: string,
    language: string,
  ): Promise<InventoryItem | null> {
    const row = await this.prisma.inventoryItem.findFirst({
      where: { userId, cardId, foil, condition: condition as CardCondition, language },
    });
    return row ? toDomain(row) : null;
  }

  async list(filter: InventoryListFilter): Promise<InventoryItem[]> {
    const where = buildWhere(filter);

    const sortBy = filter.sortBy ?? "createdAt";
    const sortDir = filter.sortDir ?? "asc";
    const dirMul = sortDir === "asc" ? 1 : -1;
    const limit = filter.limit ?? 100;
    const offset = filter.offset ?? 0;

    // El agrupado por tipo de carta es el orden primario fijo (no configurable) tanto
    // en el inventario como en los mazos, para que las cartas de un mismo tipo queden
    // siempre contiguas — por eso se ordena en memoria en vez de delegar en la base de
    // datos: hace falta el typeLine de la carta relacionada como primer criterio antes
    // que cualquier `sortBy` elegido por el usuario. Volumen bajo (colección personal).
    const rows = await this.prisma.inventoryItem.findMany({ where, include: { card: true } });
    rows.sort((a, b) => {
      const typeDiff = primaryTypePriority(a.card.typeLine) - primaryTypePriority(b.card.typeLine);
      if (typeDiff !== 0) return typeDiff;
      return dirMul * compareSecondary(a, b, sortBy);
    });

    return rows.slice(offset, offset + limit).map(toDomain);
  }

  async count(filter: InventoryListFilter): Promise<number> {
    const where = buildWhere(filter);
    return this.prisma.inventoryItem.count({ where });
  }

  async listDistinctSets(userId: string): Promise<InventorySetSummary[]> {
    const cards = await this.prisma.card.findMany({
      where: { inventoryItems: { some: { userId } } },
      select: { setCode: true, setName: true },
      distinct: ["setCode"],
      orderBy: { setName: "asc" },
    });
    return cards;
  }

  async sumQuantityByOracleId(userId: string, oracleId: string): Promise<number> {
    const result = await this.prisma.inventoryItem.aggregate({
      where: { userId, card: { oracleId } },
      _sum: { quantity: true },
    });
    return result._sum.quantity ?? 0;
  }

  async save(item: InventoryItem): Promise<InventoryItem> {
    const props = item.toProps();
    const data = {
      userId: props.userId,
      cardId: props.cardId,
      quantity: props.quantity,
      foil: props.foil,
      condition: props.condition,
      language: props.language,
      notes: props.notes,
      acquiredAt: props.acquiredAt,
      acquiredPriceUsd: props.acquiredPriceUsd?.amount ?? null,
    };

    const row = props.id
      ? await this.prisma.inventoryItem.update({ where: { id: props.id }, data })
      : await this.prisma.inventoryItem.create({ data });

    return toDomain(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.inventoryItem.delete({ where: { id } });
  }
}
