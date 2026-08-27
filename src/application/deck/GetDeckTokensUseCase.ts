import { CardCatalogService } from "../catalog/CardCatalogService";
import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";

/**
 * Desde esta fecha, cualquier carta cacheada ya trae `tokenParts` fiable (extraído
 * de `all_parts` de Scryfall). Las cartas cacheadas antes tienen `tokenParts: []`
 * pero no porque no creen fichas, sino porque todavía no se comprobó — así que las
 * volvemos a pedir a Scryfall una vez, y a partir de ahí el caché ya queda al día.
 */
const TOKEN_PARTS_SUPPORT_SINCE = new Date("2026-08-27T14:14:00Z");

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
    const cachedSourceCards = await this.cardRepository.findByIds(uniqueSourceIds);
    const cachedById = new Map(cachedSourceCards.map((c) => [c.id, c]));

    const sourceCards: Card[] = [];
    for (const cardId of uniqueSourceIds) {
      const cached = cachedById.get(cardId);
      if (cached && cached.lastSyncedAt >= TOKEN_PARTS_SUPPORT_SINCE) {
        sourceCards.push(cached);
        continue;
      }
      // Nunca se comprobó con la lógica de tokenParts (o ni siquiera está cacheada) — refrescar una vez.
      const refreshed = await this.cardCatalogService.refetchById(cardId);
      if (refreshed) sourceCards.push(refreshed);
      else if (cached) sourceCards.push(cached);
    }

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
