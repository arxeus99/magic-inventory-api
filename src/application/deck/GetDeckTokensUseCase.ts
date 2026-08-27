import { CardCatalogService } from "../catalog/CardCatalogService";
import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";

/**
 * Fichas (tokens) que las cartas del mazo pueden crear — detectadas a partir de
 * `Card.tokenParts` (relleno desde `all_parts` de Scryfall al cachear cada carta).
 * No hace falta guardar nada aparte por mazo: basta con mirar qué tokens referencian
 * las cartas que ya están en él.
 */
export class GetDeckTokensUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly cardRepository: CardRepository,
    private readonly cardCatalogService: CardCatalogService,
  ) {}

  async execute(deckId: string, userId: string): Promise<Card[]> {
    const deck = await this.deckRepository.findById(deckId);
    if (!deck || deck.userId !== userId) {
      throw new NotFoundError(`No se encontró el mazo ${deckId}`);
    }

    const sourceCardIds = [
      ...deck.entries.map((e) => e.cardId),
      ...(deck.commanderCardId ? [deck.commanderCardId] : []),
    ];
    const uniqueSourceIds = [...new Set(sourceCardIds)];
    const sourceCards = await this.cardRepository.findByIds(uniqueSourceIds);

    const tokenIds = new Set<string>();
    for (const card of sourceCards) {
      for (const part of card.tokenParts) {
        tokenIds.add(part.id);
      }
    }

    const tokens: Card[] = [];
    for (const tokenId of tokenIds) {
      const token = await this.cardCatalogService.getOrFetchById(tokenId);
      if (token) tokens.push(token);
    }
    return tokens;
  }
}
