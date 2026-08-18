import { PreconDeck } from "../../domain/precon/PreconDeck";
import { PreconDeckRepository } from "../../domain/precon/PreconDeckRepository";
import { MtgJsonClient } from "../../infrastructure/external/mtgjson/MtgJsonClient";
import { mapDeckFileToCardRefs } from "../../infrastructure/external/mtgjson/MtgJsonMapper";

/**
 * Cache-aside sobre MTGJSON: el índice de los ~190 precons de Commander se
 * sincroniza una vez (son datos históricos, casi no cambian, WotC saca precons
 * nuevos solo unas pocas veces al año), y la lista de cartas de cada uno se trae
 * bajo demanda la primera vez que alguien lo abre.
 */
export class PreconDeckCatalogService {
  constructor(
    private readonly preconDeckRepository: PreconDeckRepository,
    private readonly mtgJsonClient: MtgJsonClient,
  ) {}

  async ensureIndexFresh(): Promise<void> {
    const isEmpty = await this.preconDeckRepository.isEmpty();
    if (!isEmpty) return;

    const entries = await this.mtgJsonClient.fetchCommanderDeckIndex();
    await this.preconDeckRepository.upsertIndex(
      entries.map((e) => ({
        mtgjsonCode: e.fileName,
        name: e.name,
        setCode: e.code,
        releaseDate: e.releaseDate ? new Date(e.releaseDate) : null,
      })),
    );
  }

  async ensureCardsCached(deck: PreconDeck): Promise<PreconDeck> {
    if (deck.cardsCached) return deck;
    const raw = await this.mtgJsonClient.fetchDeckByFileName(deck.mtgjsonCode);
    const cards = mapDeckFileToCardRefs(raw);
    return this.preconDeckRepository.saveCards(deck.id!, cards);
  }
}
