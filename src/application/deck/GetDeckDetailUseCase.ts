import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { Deck } from "../../domain/deck/Deck";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { DeckValidationResult, DeckValidationService } from "../../domain/deck/DeckValidationService";
import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { Money } from "../../domain/pricing/Money";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export interface DeckCardView {
  cardId: string;
  quantity: number;
  card: Card | null;
  latestPrice: PriceSnapshot | null;
  /** Cuántas copias de esta carta (cualquier edición) tiene el usuario en su colección. */
  ownedQuantity: number;
}

export interface DeckDetail {
  deck: Deck;
  commander: DeckCardView | null;
  coverCard: Card | null;
  entries: DeckCardView[];
  validation: DeckValidationResult;
  totalValueUsd: number | null;
  totalValueEur: number | null;
}

export class GetDeckDetailUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
    private readonly inventoryRepository: InventoryRepository,
    private readonly deckValidationService: DeckValidationService,
  ) {}

  async execute(deckId: string, userId: string): Promise<DeckDetail> {
    const deck = await this.deckRepository.findById(deckId);
    if (!deck || deck.userId !== userId) {
      throw new NotFoundError(`No se encontró el mazo ${deckId}`);
    }

    const allCardIds = [
      ...deck.entries.map((e) => e.cardId),
      ...(deck.commanderCardId ? [deck.commanderCardId] : []),
      ...(deck.coverCardId ? [deck.coverCardId] : []),
    ];
    const uniqueCardIds = [...new Set(allCardIds)];
    const cards = await this.cardRepository.findByIds(uniqueCardIds);
    const cardsById = new Map(cards.map((c) => [c.id, c]));

    const prices = await this.priceSnapshotRepository.findLatestByCardIds(uniqueCardIds);

    const ownedByOracleId = new Map<string, number>();
    for (const card of cards) {
      if (!ownedByOracleId.has(card.oracleId)) {
        ownedByOracleId.set(card.oracleId, await this.inventoryRepository.sumQuantityByOracleId(userId, card.oracleId));
      }
    }

    const toView = (cardId: string, quantity: number): DeckCardView => {
      const card = cardsById.get(cardId) ?? null;
      return {
        cardId,
        quantity,
        card,
        latestPrice: prices.get(cardId) ?? null,
        ownedQuantity: card ? (ownedByOracleId.get(card.oracleId) ?? 0) : 0,
      };
    };

    const entries = deck.entries.map((e) => toView(e.cardId, e.quantity));
    const commander = deck.commanderCardId ? toView(deck.commanderCardId, 1) : null;
    const coverCard = deck.coverCardId ? (cardsById.get(deck.coverCardId) ?? null) : null;

    const validation = this.deckValidationService.validate(deck, cardsById);

    let totalUsd = Money.zero("USD");
    let totalEur = Money.zero("EUR");
    let hasAnyUsdPrice = false;
    let hasAnyEurPrice = false;
    for (const view of [...entries, ...(commander ? [commander] : [])]) {
      if (view.latestPrice?.usd) {
        totalUsd = totalUsd.add(view.latestPrice.usd.multiply(view.quantity));
        hasAnyUsdPrice = true;
      }
      if (view.latestPrice?.eur) {
        totalEur = totalEur.add(view.latestPrice.eur.multiply(view.quantity));
        hasAnyEurPrice = true;
      }
    }

    return {
      deck,
      commander,
      coverCard,
      entries,
      validation,
      totalValueUsd: hasAnyUsdPrice ? totalUsd.amount : null,
      totalValueEur: hasAnyEurPrice ? totalEur.amount : null,
    };
  }
}
