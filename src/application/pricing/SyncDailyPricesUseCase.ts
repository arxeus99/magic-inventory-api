import { CardRepository } from "../../domain/catalog/CardRepository";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { ScryfallClient } from "../../infrastructure/external/scryfall/ScryfallClient";
import { ScryfallMapper } from "../../infrastructure/external/scryfall/ScryfallMapper";
import { sleep } from "../../shared/utils/sleep";

export interface SyncDailyPricesResult {
  total: number;
  succeeded: number;
  failed: number;
}

/**
 * Recorre todas las cartas cacheadas localmente (el catálogo de cartas que el usuario
 * ya identificó o tiene en inventario) y guarda un snapshot de precio del día de hoy.
 * De paso refresca la carta entera (incluidas legalities: rotación de Standard,
 * nuevas cartas baneadas...), ya que Scryfall nos la da igual al pedir el precio.
 * Pensado para correr una vez al día vía cron.
 */
export class SyncDailyPricesUseCase {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
    private readonly scryfallClient: ScryfallClient,
    private readonly delayMsBetweenRequests = 100,
  ) {}

  async execute(): Promise<SyncDailyPricesResult> {
    const cardIds = await this.cardRepository.listAllIds();
    let succeeded = 0;
    let failed = 0;
    const today = new Date();

    for (const cardId of cardIds) {
      try {
        const raw = await this.scryfallClient.findById(cardId);
        await this.cardRepository.upsert(ScryfallMapper.toDomainCard(raw));
        await this.priceSnapshotRepository.save(ScryfallMapper.toPriceSnapshot(raw, today));
        succeeded += 1;
      } catch {
        failed += 1;
      }
      await sleep(this.delayMsBetweenRequests);
    }

    return { total: cardIds.length, succeeded, failed };
  }
}
