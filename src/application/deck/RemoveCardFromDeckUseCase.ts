import { Deck } from "../../domain/deck/Deck";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export class RemoveCardFromDeckUseCase {
  constructor(private readonly deckRepository: DeckRepository) {}

  async execute(deckId: string, cardId: string, userId: string): Promise<Deck> {
    const deck = await this.deckRepository.findById(deckId);
    if (!deck || deck.userId !== userId) {
      throw new NotFoundError(`No se encontró el mazo ${deckId}`);
    }

    deck.removeCard(cardId);
    return this.deckRepository.save(deck);
  }
}
