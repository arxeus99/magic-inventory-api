import { CardCatalogService } from "../catalog/CardCatalogService";
import { Deck } from "../../domain/deck/Deck";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { PreconDeckRepository } from "../../domain/precon/PreconDeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";
import { sleep } from "../../shared/utils/sleep";
import { PreconDeckCatalogService } from "./PreconDeckCatalogService";

export interface ImportPreconDeckInput {
  userId: string;
  preconDeckId: string;
  deckName?: string;
}

export interface MissingCollectionCard {
  cardId: string;
  name: string;
  neededQuantity: number;
  ownedQuantity: number;
}

export interface ImportPreconDeckResult {
  deckId: string;
  missingFromCollection: MissingCollectionCard[];
}

/**
 * Importa un mazo precon completo: crea un Deck de Commander real con el
 * comandante y todas las cartas (usando el scryfallId exacto que da MTGJSON,
 * sin ambigüedad de edición), y de paso calcula qué cartas te faltan en la
 * colección para poder ofrecer una acción en bloque en vez de 99 preguntas
 * sueltas ("¿colección o buscados?" por cada carta sería inviable aquí).
 */
export class ImportPreconDeckUseCase {
  constructor(
    private readonly preconDeckRepository: PreconDeckRepository,
    private readonly preconCatalogService: PreconDeckCatalogService,
    private readonly deckRepository: DeckRepository,
    private readonly cardCatalogService: CardCatalogService,
    private readonly inventoryRepository: InventoryRepository,
    private readonly delayMsBetweenRequests = 100,
  ) {}

  async execute(input: ImportPreconDeckInput): Promise<ImportPreconDeckResult> {
    const precon = await this.preconDeckRepository.findById(input.preconDeckId);
    if (!precon) {
      throw new NotFoundError(`No se encontró el mazo preconstruido ${input.preconDeckId}`);
    }
    const full = await this.preconCatalogService.ensureCardsCached(precon);

    const deck = Deck.create({
      userId: input.userId,
      name: input.deckName?.trim() || full.name,
      format: "commander",
      commanderCardId: null,
      coverCardId: null,
      sourcePreconDeckId: precon.id!,
      entries: [],
    });

    const missingFromCollection: MissingCollectionCard[] = [];

    for (const ref of full.cards) {
      const card = await this.cardCatalogService.getOrFetchById(ref.scryfallId);
      if (card) {
        if (ref.isCommander) {
          deck.setCommander(card.id);
        } else {
          deck.addCard(card.id, ref.quantity);
        }

        const owned = await this.inventoryRepository.sumQuantityByOracleId(input.userId, card.oracleId);
        if (owned < ref.quantity) {
          missingFromCollection.push({
            cardId: card.id,
            name: card.name,
            neededQuantity: ref.quantity,
            ownedQuantity: owned,
          });
        }
      }
      await sleep(this.delayMsBetweenRequests);
    }

    const saved = await this.deckRepository.save(deck);
    return { deckId: saved.id!, missingFromCollection };
  }
}
