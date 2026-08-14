import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { Money } from "../../domain/pricing/Money";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";

export interface InventoryValueResult {
  totalUsd: number;
  itemsCounted: number;
  itemsMissingPrice: number;
}

/** Suma el valor de mercado aproximado de todo el inventario, usando el último precio conocido de cada carta. */
export class GetInventoryValueUseCase {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
  ) {}

  async execute(): Promise<InventoryValueResult> {
    const items = await this.inventoryRepository.list({ limit: 100_000 });
    const cardIds = [...new Set(items.map((i) => i.cardId))];
    const prices = await this.priceSnapshotRepository.findLatestByCardIds(cardIds);

    let total = Money.zero("USD");
    let itemsMissingPrice = 0;

    for (const item of items) {
      const snapshot = prices.get(item.cardId);
      const unitPrice = item.foil ? snapshot?.usdFoil : snapshot?.usd;
      if (!unitPrice) {
        itemsMissingPrice += 1;
        continue;
      }
      total = total.add(item.estimatedValue(unitPrice));
    }

    return { totalUsd: total.amount, itemsCounted: items.length, itemsMissingPrice };
  }
}
