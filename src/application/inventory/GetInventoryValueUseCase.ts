import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { Money } from "../../domain/pricing/Money";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";

export interface InventoryValueResult {
  totalUsd: number;
  totalEur: number;
  itemsCounted: number;
  itemsMissingPrice: number;
}

/** Suma el valor de mercado aproximado de todo el inventario, usando el último precio conocido de cada carta. */
export class GetInventoryValueUseCase {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
  ) {}

  async execute(userId: string): Promise<InventoryValueResult> {
    const items = await this.inventoryRepository.list({ userId, limit: 100_000 });
    const cardIds = [...new Set(items.map((i) => i.cardId))];
    const prices = await this.priceSnapshotRepository.findLatestByCardIds(cardIds);

    let totalUsd = Money.zero("USD");
    let totalEur = Money.zero("EUR");
    let itemsMissingPrice = 0;

    for (const item of items) {
      const snapshot = prices.get(item.cardId);
      const unitPriceUsd = item.foil ? snapshot?.usdFoil : snapshot?.usd;
      const unitPriceEur = item.foil ? snapshot?.eurFoil : snapshot?.eur;
      if (!unitPriceUsd && !unitPriceEur) {
        itemsMissingPrice += 1;
        continue;
      }
      if (unitPriceUsd) totalUsd = totalUsd.add(item.estimatedValue(unitPriceUsd));
      if (unitPriceEur) totalEur = totalEur.add(item.estimatedValue(unitPriceEur));
    }

    return { totalUsd: totalUsd.amount, totalEur: totalEur.amount, itemsCounted: items.length, itemsMissingPrice };
  }
}
