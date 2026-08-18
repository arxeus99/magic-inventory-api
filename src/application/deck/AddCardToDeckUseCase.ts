import { CardCatalogService } from "../catalog/CardCatalogService";
import { Deck } from "../../domain/deck/Deck";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export interface AddCardToDeckInput {
  deckId: string;
  userId: string;
  cardId: string;
  quantity?: number;
}

export class AddCardToDeckUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly catalogService: CardCatalogService,
  ) {}

  async execute(input: AddCardToDeckInput): Promise<Deck> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck || deck.userId !== input.userId) {
      throw new NotFoundError(`No se encontró el mazo ${input.deckId}`);
    }

    const card = await this.catalogService.getOrFetchById(input.cardId);
    if (!card) {
      throw new NotFoundError(`No se encontró la carta ${input.cardId}`);
    }

    deck.addCard(card.id, input.quantity ?? 1);
    return this.deckRepository.save(deck);
  }
}
