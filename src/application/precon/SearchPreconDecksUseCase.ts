import { PreconDeck } from "../../domain/precon/PreconDeck";
import { PreconDeckRepository } from "../../domain/precon/PreconDeckRepository";
import { ValidationError } from "../../shared/errors/AppError";
import { PreconDeckCatalogService } from "./PreconDeckCatalogService";

export class SearchPreconDecksUseCase {
  constructor(
    private readonly preconDeckRepository: PreconDeckRepository,
    private readonly catalogService: PreconDeckCatalogService,
  ) {}

  async execute(query: string): Promise<PreconDeck[]> {
    if (!query.trim()) {
      throw new ValidationError("query no puede estar vacío");
    }
    await this.catalogService.ensureIndexFresh();
    return this.preconDeckRepository.search(query.trim());
  }
}
