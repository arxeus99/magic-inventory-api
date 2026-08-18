import { WishlistItem as PrismaWishlistRow, PrismaClient } from "@prisma/client";
import { WishlistItem } from "../../../domain/wishlist/WishlistItem";
import { WishlistRepository } from "../../../domain/wishlist/WishlistRepository";

function toDomain(row: PrismaWishlistRow): WishlistItem {
  return WishlistItem.create({
    id: row.id,
    userId: row.userId,
    cardId: row.cardId,
    quantity: row.quantity,
    foil: row.foil,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export class PrismaWishlistRepository implements WishlistRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<WishlistItem | null> {
    const row = await this.prisma.wishlistItem.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByCardId(userId: string, cardId: string): Promise<WishlistItem | null> {
    const row = await this.prisma.wishlistItem.findFirst({ where: { userId, cardId } });
    return row ? toDomain(row) : null;
  }

  async list(userId: string): Promise<WishlistItem[]> {
    const rows = await this.prisma.wishlistItem.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
    return rows.map(toDomain);
  }

  async sumQuantityByOracleId(userId: string, oracleId: string): Promise<number> {
    const result = await this.prisma.wishlistItem.aggregate({
      where: { userId, card: { oracleId } },
      _sum: { quantity: true },
    });
    return result._sum.quantity ?? 0;
  }

  async save(item: WishlistItem): Promise<WishlistItem> {
    const props = item.toProps();
    const data = {
      userId: props.userId,
      cardId: props.cardId,
      quantity: props.quantity,
      foil: props.foil,
      notes: props.notes,
    };

    const row = props.id
      ? await this.prisma.wishlistItem.update({ where: { id: props.id }, data })
      : await this.prisma.wishlistItem.create({ data });

    return toDomain(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.wishlistItem.delete({ where: { id } });
  }
}
