import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export class RemoveInventoryItemUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(id: string, userId: string): Promise<void> {
    const item = await this.inventoryRepository.findById(id);
    if (!item || item.userId !== userId) {
      throw new NotFoundError(`No se encontró el ítem de inventario ${id}`);
    }
    await this.inventoryRepository.delete(id);
  }
}
