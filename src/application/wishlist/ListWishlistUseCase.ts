import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { WishlistItem } from "../../domain/wishlist/WishlistItem";
import { WishlistRepository } from "../../domain/wishlist/WishlistRepository";

export interface WishlistItemView {
  item: WishlistItem;
  card: Card | null;
  latestPrice: PriceSnapshot | null;
}

export class ListWishlistUseCase {
  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
  ) {}

  async execute(userId: string): Promise<WishlistItemView[]> {
    const items = await this.wishlistRepository.list(userId);
    if (items.length === 0) return [];

    const cardIds = [...new Set(items.map((i) => i.cardId))];
    const cards = await this.cardRepository.findByIds(cardIds);
    const cardsById = new Map(cards.map((c) => [c.id, c]));
    const pricesByCardId = await this.priceSnapshotRepository.findLatestByCardIds(cardIds);

    return items.map((item) => ({
      item,
      card: cardsById.get(item.cardId) ?? null,
      latestPrice: pricesByCardId.get(item.cardId) ?? null,
    }));
  }
}
