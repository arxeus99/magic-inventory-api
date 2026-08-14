import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { ScryfallClient } from "../../infrastructure/external/scryfall/ScryfallClient";
import { ScryfallMapper } from "../../infrastructure/external/scryfall/ScryfallMapper";
import { ScryfallCard } from "../../infrastructure/external/scryfall/ScryfallTypes";

/**
 * Servicio de aplicación compartido: mantiene el catálogo local (Card + PriceSnapshot)
 * al día contra Scryfall bajo demanda ("cache-aside"). Usado por varios casos de uso
 * (identificar carta, agregar al inventario, ver detalle).
 */
export class CardCatalogService {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
    private readonly scryfallClient: ScryfallClient,
  ) {}

  private async cache(raw: ScryfallCard): Promise<Card> {
    const card = ScryfallMapper.toDomainCard(raw);
    await this.cardRepository.upsert(card);
    await this.priceSnapshotRepository.save(ScryfallMapper.toPriceSnapshot(raw, new Date()));
    return card;
  }

  async getOrFetchById(id: string): Promise<Card | null> {
    const existing = await this.cardRepository.findById(id);
    if (existing) return existing;

    try {
      const raw = await this.scryfallClient.findById(id);
      return await this.cache(raw);
    } catch {
      return null;
    }
  }

  async fetchAndCacheByFuzzyName(name: string, setCode?: string): Promise<Card | null> {
    try {
      const raw = await this.scryfallClient.findByFuzzyName(name, setCode);
      return await this.cache(raw);
    } catch {
      return null;
    }
  }

  async autocompleteNames(query: string): Promise<string[]> {
    try {
      return await this.scryfallClient.autocomplete(query);
    } catch {
      return [];
    }
  }
}
