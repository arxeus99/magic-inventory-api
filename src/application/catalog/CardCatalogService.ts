import { Card } from "../../domain/catalog/Card";
import { CardImageHashRepository } from "../../domain/catalog/CardImageHashRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { ImageHasher } from "../../domain/catalog/ImageHasher";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { fetchImageBuffer } from "../../infrastructure/external/imaging/fetchImageBuffer";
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
    private readonly imageHashRepository: CardImageHashRepository,
    private readonly imageHasher: ImageHasher,
  ) {}

  private async cache(raw: ScryfallCard): Promise<Card> {
    const card = ScryfallMapper.toDomainCard(raw);
    await this.cardRepository.upsert(card);
    await this.priceSnapshotRepository.save(ScryfallMapper.toPriceSnapshot(raw, new Date()));
    // Fire-and-forget: no bloquea la respuesta (esto pasa en cada búsqueda) — el índice de
    // reconocimiento por foto crece solo, en segundo plano, a medida que se usa la app.
    this.indexImageHash(card).catch(() => {
      /* si falla, BackfillImageHashesUseCase la recogerá más tarde */
    });
    return card;
  }

  private async indexImageHash(card: Card): Promise<void> {
    const imageUrl = card.images.normal ?? card.images.small;
    if (!imageUrl) return;
    const buffer = await fetchImageBuffer(imageUrl);
    const hash = await this.imageHasher.hash(buffer);
    await this.imageHashRepository.save(card.id, hash);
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
   *
   * Primero se prueba una coincidencia EXACTA de nombre (operador `!`): el orden de
   * relevancia de Scryfall para texto libre puede enterrar el nombre exacto entre
   * decenas de cartas que solo lo contienen como sustring (p.ej. buscar "Pantano" —
   * la tierra básica Swamp en español— devuelve antes cartas como "Bog Witch" o
   * "Bogstomper" cuyo nombre traducido contiene "pantano", dejando la básica en la
   * posición ~46 de 52, muy por debajo de cualquier límite razonable). El operador
   * `!` además ignora tildes (buscar "relampago" sin tilde encuentra "Relámpago").
   * Si hay coincidencia exacta se antepone; el resto del hueco hasta `limit` se
   * rellena con `name:"..."` (busca solo en el nombre, no en el texto de reglas, y
   * también ignora tildes en coincidencias parciales — a diferencia de la búsqueda
   * de texto libre entre comillas, que si es sensible a tildes).
   */
  async searchAndCache(query: string, limit = 12): Promise<Card[]> {
    const sanitized = query.replace(/["\\]/g, "").trim();
    if (!sanitized) return [];

    const seenOracleIds = new Set<string>();
    const cards: Card[] = [];

    const addFrom = async (rawCards: ScryfallCard[]) => {
      for (const raw of rawCards) {
        if (cards.length >= limit) break;
        const dedupeKey = raw.oracle_id ?? raw.id;
        if (seenOracleIds.has(dedupeKey)) continue;
        seenOracleIds.add(dedupeKey);
        cards.push(await this.cache(raw));
      }
    };

    try {
      const exact = await this.scryfallClient.search(`!"${sanitized}" lang:any`);
      await addFrom(exact.data);
    } catch {
      // Sin coincidencia exacta — seguimos con la búsqueda por nombre.
    }

    if (cards.length < limit) {
      try {
        const broad = await this.scryfallClient.search(`name:"${sanitized}" lang:any`);
        await addFrom(broad.data);
      } catch {
        // Sin resultados — si hubo coincidencia exacta, se devuelve igual.
      }
    }

    return cards;
  }
}
