import { Card } from "../../domain/catalog/Card";
import { CardCatalogService } from "./CardCatalogService";

export interface AutocompleteCardsInput {
  query: string;
  limit?: number;
}

/**
 * Autocompletado en vivo mientras el usuario escribe: busca contra Scryfall
 * admitiendo el nombre en inglés o en cualquier otro idioma (p.ej. español).
 */
export class AutocompleteCardsUseCase {
  constructor(private readonly cardCatalogService: CardCatalogService) {}

  async execute(input: AutocompleteCardsInput): Promise<Card[]> {
    return this.cardCatalogService.searchAndCache(input.query, input.limit ?? 8);
  }
}
