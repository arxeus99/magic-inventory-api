import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export class RemoveInventoryItemUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(id: string): Promise<void> {
    const item = await this.inventoryRepository.findById(id);
    if (!item) {
      throw new NotFoundError(`No se encontró el ítem de inventario ${id}`);
    }
    await this.inventoryRepository.delete(id);
  }
}
