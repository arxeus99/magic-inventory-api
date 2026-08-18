import { PreconDeck } from "../../domain/precon/PreconDeck";
import { PreconDeckRepository } from "../../domain/precon/PreconDeckRepository";
import { NotFoundError } from "../../shared/errors/AppError";
import { PreconDeckCatalogService } from "./PreconDeckCatalogService";

export class GetPreconDeckDetailUseCase {
  constructor(
    private readonly preconDeckRepository: PreconDeckRepository,
    private readonly catalogService: PreconDeckCatalogService,
  ) {}

  async execute(id: string): Promise<PreconDeck> {
    const deck = await this.preconDeckRepository.findById(id);
    if (!deck) {
      throw new NotFoundError(`No se encontró el mazo preconstruido ${id}`);
    }
    return this.catalogService.ensureCardsCached(deck);
  }
}
