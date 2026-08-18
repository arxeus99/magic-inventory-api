import { Deck } from "../../domain/deck/Deck";
import { DeckFormat } from "../../domain/deck/DeckFormat";
import { DeckRepository } from "../../domain/deck/DeckRepository";

export interface CreateDeckInput {
  userId: string;
  name: string;
  format: DeckFormat;
}

export class CreateDeckUseCase {
  constructor(private readonly deckRepository: DeckRepository) {}

  async execute(input: CreateDeckInput): Promise<Deck> {
    const deck = Deck.create({
      userId: input.userId,
      name: input.name,
      format: input.format,
      commanderCardId: null,
      entries: [],
    });
    return this.deckRepository.save(deck);
  }
}
