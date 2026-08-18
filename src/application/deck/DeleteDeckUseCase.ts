import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export class DeleteDeckUseCase {
  constructor(private readonly deckRepository: DeckRepository) {}

  async execute(deckId: string): Promise<void> {
    const deck = await this.deckRepository.findById(deckId);
    if (!deck) {
      throw new NotFoundError(`No se encontró el mazo ${deckId}`);
    }
    await this.deckRepository.delete(deckId);
  }
}
