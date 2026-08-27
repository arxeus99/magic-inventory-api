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

  /** Ignora la caché local y vuelve a pedir la carta a Scryfall (actualiza precios, tokenParts, etc). */
  async refetchById(id: string): Promise<Card | null> {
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

  /**
   * Busca cartas por texto contra Scryfall admitiendo nombres en cualquier idioma
   * (`lang:any` hace que Scryfall compare también contra `printed_name`, no solo
   * el nombre en inglés) — así "Rayo" encuentra Lightning Bolt. Cachea cada
   * resultado localmente igual que el resto de flujos (cache-aside).
   */
  async searchAndCache(query: string, limit = 8): Promise<Card[]> {
    const sanitized = query.replace(/["\\]/g, "").trim();
    if (!sanitized) return [];

    try {
      const result = await this.scryfallClient.search(`"${sanitized}" lang:any`);
      const seenOracleIds = new Set<string>();
      const cards: Card[] = [];
      for (const raw of result.data) {
        if (cards.length >= limit) break;
        const dedupeKey = raw.oracle_id ?? raw.id;
        if (seenOracleIds.has(dedupeKey)) continue;
        seenOracleIds.add(dedupeKey);
        cards.push(await this.cache(raw));
      }
      return cards;
    } catch {
      return [];
    }
  }
}
