import { CardCatalogService } from "../catalog/CardCatalogService";
import { Deck } from "../../domain/deck/Deck";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { NotFoundError, ValidationError } from "../../shared/errors/AppError";

export interface UpdateDeckInput {
  deckId: string;
  userId: string;
  name?: string;
  /** undefined = no tocar, null = quitar comandante, string = fijar comandante */
  commanderCardId?: string | null;
  /** undefined = no tocar, null = quitar portada, string = fijar portada */
  coverCardId?: string | null;
}

export class UpdateDeckUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly catalogService: CardCatalogService,
  ) {}

  async execute(input: UpdateDeckInput): Promise<Deck> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck || deck.userId !== input.userId) {
      throw new NotFoundError(`No se encontró el mazo ${input.deckId}`);
    }

    if (input.name !== undefined) {
      deck.changeName(input.name);
    }

    if (input.commanderCardId !== undefined) {
      if (deck.format !== "commander") {
        throw new ValidationError("Solo los mazos de Commander pueden tener un comandante");
      }
      if (input.commanderCardId === null) {
        deck.setCommander(null);
      } else {
        const card = await this.catalogService.getOrFetchById(input.commanderCardId);
        if (!card) {
          throw new NotFoundError(`No se encontró la carta ${input.commanderCardId}`);
        }
        deck.setCommander(card.id);
      }
    }

    if (input.coverCardId !== undefined) {
      if (input.coverCardId === null) {
        deck.setCoverCard(null);
      } else {
        const card = await this.catalogService.getOrFetchById(input.coverCardId);
        if (!card) {
          throw new NotFoundError(`No se encontró la carta ${input.coverCardId}`);
        }
        deck.setCoverCard(card.id);
      }
    }

    return this.deckRepository.save(deck);
  }
}
