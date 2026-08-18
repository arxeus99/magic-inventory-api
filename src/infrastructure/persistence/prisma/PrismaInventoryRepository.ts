import { InventoryItem as PrismaItemRow, Prisma, PrismaClient } from "@prisma/client";
import { CardCondition, isCardCondition } from "../../../domain/inventory/CardCondition";
import { InventoryItem } from "../../../domain/inventory/InventoryItem";
import { InventoryListFilter, InventoryRepository } from "../../../domain/inventory/InventoryRepository";
import { Money } from "../../../domain/pricing/Money";

function toDomain(row: PrismaItemRow): InventoryItem {
  if (!isCardCondition(row.condition)) {
    throw new Error(`Condición inválida en base de datos para ítem ${row.id}: ${row.condition}`);
  }
  return InventoryItem.create({
    id: row.id,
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
    cardId: string,
    foil: boolean,
    condition: string,
    language: string,
  ): Promise<InventoryItem | null> {
    const row = await this.prisma.inventoryItem.findFirst({
      where: { cardId, foil, condition: condition as CardCondition, language },
    });
    return row ? toDomain(row) : null;
  }

  async list(filter: InventoryListFilter): Promise<InventoryItem[]> {
    const cardWhere: Prisma.CardWhereInput = {};
    if (filter.rarity) cardWhere.rarity = filter.rarity;
    if (filter.setCode) cardWhere.setCode = filter.setCode.toLowerCase();
    if (filter.colors?.length) cardWhere.colors = { hasSome: filter.colors };
    const where: Prisma.InventoryItemWhereInput = Object.keys(cardWhere).length ? { card: cardWhere } : {};

    const sortBy = filter.sortBy ?? "createdAt";
    const sortDir = filter.sortDir ?? "asc";
    const limit = filter.limit ?? 100;
    const offset = filter.offset ?? 0;

    if (sortBy === "color") {
      // Prisma no soporta ordenar por un campo array del lado del cliente relacionado,
      // así que para este caso ordenamos en memoria (colección personal, volumen bajo).
      const rows = await this.prisma.inventoryItem.findMany({ where, include: { card: true } });
      rows.sort((a, b) => {
        const ca = a.card.colors[0] ?? "Z";
        const cb = b.card.colors[0] ?? "Z";
        return sortDir === "asc" ? ca.localeCompare(cb) : cb.localeCompare(ca);
      });
      return rows.slice(offset, offset + limit).map(toDomain);
    }

    const orderBy: Prisma.InventoryItemOrderByWithRelationInput =
      sortBy === "createdAt"
        ? { createdAt: sortDir }
        : sortBy === "name"
          ? { card: { name: sortDir } }
          : sortBy === "rarity"
            ? { card: { rarity: sortDir } }
            : { card: { setCode: sortDir } };

    const rows = await this.prisma.inventoryItem.findMany({ where, orderBy, take: limit, skip: offset });
    return rows.map(toDomain);
  }

  async sumQuantityByOracleId(oracleId: string): Promise<number> {
    const result = await this.prisma.inventoryItem.aggregate({
      where: { card: { oracleId } },
      _sum: { quantity: true },
    });
    return result._sum.quantity ?? 0;
  }

  async save(item: InventoryItem): Promise<InventoryItem> {
    const props = item.toProps();
    const data = {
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
