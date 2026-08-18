import { Deck } from "../../domain/deck/Deck";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export interface SetDeckCardQuantityInput {
  deckId: string;
  userId: string;
  cardId: string;
  quantity: number;
}

export class SetDeckCardQuantityUseCase {
  constructor(private readonly deckRepository: DeckRepository) {}

  async execute(input: SetDeckCardQuantityInput): Promise<Deck> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck || deck.userId !== input.userId) {
      throw new NotFoundError(`No se encontró el mazo ${input.deckId}`);
    }

    deck.setCardQuantity(input.cardId, input.quantity);
    return this.deckRepository.save(deck);
  }
}
