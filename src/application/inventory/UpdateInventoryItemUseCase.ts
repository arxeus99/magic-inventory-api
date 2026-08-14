import { CardCondition } from "../../domain/inventory/CardCondition";
import { InventoryItem } from "../../domain/inventory/InventoryItem";
import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export interface UpdateInventoryItemInput {
  id: string;
  quantity?: number;
  condition?: CardCondition;
  notes?: string | null;
}

export class UpdateInventoryItemUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(input: UpdateInventoryItemInput): Promise<InventoryItem> {
    const item = await this.inventoryRepository.findById(input.id);
    if (!item) {
      throw new NotFoundError(`No se encontró el ítem de inventario ${input.id}`);
    }

    if (input.quantity !== undefined) item.changeQuantity(input.quantity);
    if (input.condition !== undefined) item.changeCondition(input.condition);
    if (input.notes !== undefined) item.changeNotes(input.notes);

    return this.inventoryRepository.save(item);
  }
}
