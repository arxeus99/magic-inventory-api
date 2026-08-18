import { CardCatalogService } from "../catalog/CardCatalogService";
import { CardCondition } from "../../domain/inventory/CardCondition";
import { InventoryItem } from "../../domain/inventory/InventoryItem";
import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export interface UpdateInventoryItemInput {
  id: string;
  userId: string;
  cardId?: string;
  quantity?: number;
  condition?: CardCondition;
  notes?: string | null;
}

export class UpdateInventoryItemUseCase {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly catalogService: CardCatalogService,
  ) {}

  async execute(input: UpdateInventoryItemInput): Promise<InventoryItem> {
    const item = await this.inventoryRepository.findById(input.id);
    if (!item || item.userId !== input.userId) {
      throw new NotFoundError(`No se encontró el ítem de inventario ${input.id}`);
    }

    if (input.cardId !== undefined && input.cardId !== item.cardId) {
      const card = await this.catalogService.getOrFetchById(input.cardId);
      if (!card) {
        throw new NotFoundError(`No se encontró la carta ${input.cardId}`);
      }
      item.changeCard(card.id);
    }
    if (input.quantity !== undefined) item.changeQuantity(input.quantity);
    if (input.condition !== undefined) item.changeCondition(input.condition);
    if (input.notes !== undefined) item.changeNotes(input.notes);

    return this.inventoryRepository.save(item);
  }
}
