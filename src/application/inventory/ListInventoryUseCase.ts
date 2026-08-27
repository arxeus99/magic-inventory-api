import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { InventoryItem } from "../../domain/inventory/InventoryItem";
import { InventoryListFilter, InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";

export interface InventoryItemView {
  item: InventoryItem;
  card: Card | null;
  latestPrice: PriceSnapshot | null;
}

export interface InventoryListResult {
  items: InventoryItemView[];
  total: number;
}

/** Lista el inventario y lo enriquece con los datos de la carta y su último precio conocido. */
export class ListInventoryUseCase {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
  ) {}

  async execute(filter: InventoryListFilter): Promise<InventoryListResult> {
    const [items, total] = await Promise.all([
      this.inventoryRepository.list(filter),
      this.inventoryRepository.count(filter),
    ]);
    if (items.length === 0) return { items: [], total };

    const cardIds = [...new Set(items.map((i) => i.cardId))];
    const [cards, pricesByCardId] = await Promise.all([
      this.cardRepository.findByIds(cardIds),
      this.priceSnapshotRepository.findLatestByCardIds(cardIds),
    ]);
    const cardsById = new Map(cards.map((c) => [c.id, c]));

    const views = items.map((item) => ({
      item,
      card: cardsById.get(item.cardId) ?? null,
      latestPrice: pricesByCardId.get(item.cardId) ?? null,
    }));

    return { items: views, total };
  }
}
