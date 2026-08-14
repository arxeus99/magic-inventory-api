import { CardRepository, CardSearchFilter } from "../../domain/catalog/CardRepository";
import { Card } from "../../domain/catalog/Card";
import { ScryfallClient } from "../../infrastructure/external/scryfall/ScryfallClient";
import { ScryfallMapper } from "../../infrastructure/external/scryfall/ScryfallMapper";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";

/**
 * Busca cartas en el catálogo local (cacheado). Si no hay resultados y se dio un
 * nombre, cae a una búsqueda en vivo contra Scryfall y cachea lo que encuentre.
 */
export class SearchCardsUseCase {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
    private readonly scryfallClient: ScryfallClient,
  ) {}

  async execute(filter: CardSearchFilter): Promise<Card[]> {
    const local = await this.cardRepository.search(filter);
    if (local.length > 0 || !filter.name) {
      return local;
    }

    try {
      const results = await this.scryfallClient.search(`name:"${filter.name}"`);
      for (const raw of results.data.slice(0, filter.limit ?? 20)) {
        const card = ScryfallMapper.toDomainCard(raw);
        await this.cardRepository.upsert(card);
        await this.priceSnapshotRepository.save(ScryfallMapper.toPriceSnapshot(raw, new Date()));
      }
    } catch {
      // Sin resultados en Scryfall tampoco: devolvemos lista vacía más abajo.
    }

    return this.cardRepository.search(filter);
  }
}
