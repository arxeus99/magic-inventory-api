import { CardCondition } from "../../domain/inventory/CardCondition";
import { InventoryItem } from "../../domain/inventory/InventoryItem";
import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { Money } from "../../domain/pricing/Money";
import { NotFoundError, ValidationError } from "../../shared/errors/AppError";
import { CardCatalogService } from "../catalog/CardCatalogService";

export interface AddInventoryItemInput {
  userId: string;
  cardId: string;
  quantity?: number;
  foil?: boolean;
  condition?: CardCondition;
  language?: string;
  notes?: string;
  acquiredAt?: Date;
  acquiredPriceUsd?: number;
}

/**
 * Agrega copias de una carta al inventario. Si ya existe una pila idéntica
 * (misma carta/foil/condición/idioma), suma la cantidad en vez de duplicar filas.
 */
export class AddInventoryItemUseCase {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly catalogService: CardCatalogService,
  ) {}

  async execute(input: AddInventoryItemInput): Promise<InventoryItem> {
    const quantity = input.quantity ?? 1;
    if (quantity < 1) {
      throw new ValidationError("quantity debe ser al menos 1");
    }

    const card = await this.catalogService.getOrFetchById(input.cardId);
    if (!card) {
      throw new NotFoundError(`No se encontró la carta ${input.cardId}`);
    }

    const foil = input.foil ?? false;
    const condition = input.condition ?? "NM";
    const language = input.language ?? "en";

    const existing = await this.inventoryRepository.findMatching(input.userId, card.id, foil, condition, language);
    if (existing) {
      existing.changeQuantity(existing.quantity + quantity);
      return this.inventoryRepository.save(existing);
    }

    const item = InventoryItem.create({
      userId: input.userId,
      cardId: card.id,
      quantity,
      foil,
      condition,
      language,
      notes: input.notes ?? null,
      acquiredAt: input.acquiredAt ?? null,
      acquiredPriceUsd: Money.fromDecimal(input.acquiredPriceUsd ?? null, "USD"),
    });

    return this.inventoryRepository.save(item);
  }
}
