import { DeckRepository, DeckSummary } from "../../domain/deck/DeckRepository";

export class ListDecksUseCase {
  constructor(private readonly deckRepository: DeckRepository) {}

  execute(userId: string): Promise<DeckSummary[]> {
    return this.deckRepository.list(userId);
  }
}
