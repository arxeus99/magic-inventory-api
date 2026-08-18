import { InventoryRepository, InventorySetSummary } from "../../domain/inventory/InventoryRepository";

/** Expansiones distintas presentes en el inventario del usuario, para alimentar un selector. */
export class ListInventorySetsUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  execute(userId: string): Promise<InventorySetSummary[]> {
    return this.inventoryRepository.listDistinctSets(userId);
  }
}
