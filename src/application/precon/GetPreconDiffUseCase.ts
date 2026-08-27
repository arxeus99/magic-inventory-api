import { CardRepository } from "../../domain/catalog/CardRepository";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { PreconDeckRepository } from "../../domain/precon/PreconDeckRepository";
import { NotFoundError, ValidationError } from "../../shared/errors/AppError";
import { PreconDeckCatalogService } from "./PreconDeckCatalogService";

export interface PreconDiffEntry {
  cardId: string;
  name: string;
  preconQuantity: number;
  deckQuantity: number;
}

export interface PreconDiffResult {
  preconDeckId: string;
  preconDeckName: string;
  /** Cartas del precon original que faltan (o están de menos) en el mazo actual. */
  missing: PreconDiffEntry[];
  /** Cartas del mazo actual que no estaban en el precon original (o hay de más). */
  extra: PreconDiffEntry[];
}

/**
 * Compara el mazo actual contra la lista original del precon del que viene
 * (Deck.sourcePreconDeckId), para saber exactamente qué cartas hay que volver
 * a cambiar para restaurarlo. No hace falta guardar una copia de la lista
 * original: el scryfallId de PreconDeckCard es el mismo id que Card.id, así
 * que basta con comparar contra el precon cacheado.
 */
export class GetPreconDiffUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly preconDeckRepository: PreconDeckRepository,
    private readonly preconCatalogService: PreconDeckCatalogService,
    private readonly cardRepository: CardRepository,
  ) {}

  async execute(deckId: string, userId: string): Promise<PreconDiffResult> {
    const deck = await this.deckRepository.findById(deckId);
    if (!deck || deck.userId !== userId) {
      throw new NotFoundError(`No se encontró el mazo ${deckId}`);
    }
    if (!deck.sourcePreconDeckId) {
      throw new ValidationError("Este mazo no viene de un precon, no hay nada con qué compararlo");
    }

    const precon = await this.preconDeckRepository.findById(deck.sourcePreconDeckId);
    if (!precon) {
      throw new NotFoundError(`No se encontró el precon original del mazo ${deckId}`);
    }
    const full = await this.preconCatalogService.ensureCardsCached(precon);

    const deckQuantities = new Map<string, number>();
    for (const entry of deck.entries) {
      deckQuantities.set(entry.cardId, (deckQuantities.get(entry.cardId) ?? 0) + entry.quantity);
    }
    if (deck.commanderCardId) {
      deckQuantities.set(deck.commanderCardId, (deckQuantities.get(deck.commanderCardId) ?? 0) + 1);
    }

    const preconByCardId = new Map(full.cards.map((c) => [c.scryfallId, c]));

    const missing: PreconDiffEntry[] = [];
    for (const preconCard of full.cards) {
      const deckQuantity = deckQuantities.get(preconCard.scryfallId) ?? 0;
      if (deckQuantity < preconCard.quantity) {
        missing.push({
          cardId: preconCard.scryfallId,
          name: preconCard.name,
          preconQuantity: preconCard.quantity,
          deckQuantity,
        });
      }
    }

    const extraCardIds: string[] = [];
    for (const [cardId, deckQuantity] of deckQuantities) {
      const preconQuantity = preconByCardId.get(cardId)?.quantity ?? 0;
      if (deckQuantity > preconQuantity) {
        extraCardIds.push(cardId);
      }
    }
    const extraCards = await this.cardRepository.findByIds(extraCardIds);
    const extraCardNames = new Map(extraCards.map((c) => [c.id, c.name]));
    const extra: PreconDiffEntry[] = extraCardIds.map((cardId) => ({
      cardId,
      name: preconByCardId.get(cardId)?.name ?? extraCardNames.get(cardId) ?? cardId,
      preconQuantity: preconByCardId.get(cardId)?.quantity ?? 0,
      deckQuantity: deckQuantities.get(cardId)!,
    }));

    return {
      preconDeckId: full.id!,
      preconDeckName: full.name,
      missing,
      extra,
    };
  }
}
