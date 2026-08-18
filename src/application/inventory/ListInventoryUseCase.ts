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
    const cards = await Promise.all(cardIds.map((id) => this.cardRepository.findById(id)));
    const cardsById = new Map(cardIds.map((id, idx) => [id, cards[idx]]));
    const pricesByCardId = await this.priceSnapshotRepository.findLatestByCardIds(cardIds);

    const views = items.map((item) => ({
      item,
      card: cardsById.get(item.cardId) ?? null,
      latestPrice: pricesByCardId.get(item.cardId) ?? null,
    }));

    return { items: views, total };
  }
}
