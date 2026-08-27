import { CardCatalogService } from "../catalog/CardCatalogService";
import { Deck } from "../../domain/deck/Deck";
import { DeckFormat } from "../../domain/deck/DeckFormat";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export interface CreateDeckInput {
  userId: string;
  name: string;
  format: DeckFormat;
  coverCardId?: string;
}

export class CreateDeckUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly catalogService: CardCatalogService,
  ) {}

  async execute(input: CreateDeckInput): Promise<Deck> {
    let coverCardId: string | null = null;
    if (input.coverCardId) {
      const card = await this.catalogService.getOrFetchById(input.coverCardId);
      if (!card) {
        throw new NotFoundError(`No se encontró la carta ${input.coverCardId}`);
      }
      coverCardId = card.id;
    }

    const deck = Deck.create({
      userId: input.userId,
      name: input.name,
      format: input.format,
      commanderCardId: null,
      coverCardId,
      sourcePreconDeckId: null,
      entries: [],
    });
    return this.deckRepository.save(deck);
  }
}
