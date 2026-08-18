import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { WishlistRepository } from "../../domain/wishlist/WishlistRepository";

export interface CardOwnership {
  ownedQuantity: number;
  wishlistQuantity: number;
}

/**
 * Cuántas copias de una carta (agrupadas por oracleId, cualquier edición cuenta)
 * tiene ya el usuario en su colección, y cuántas tiene pedidas en la lista de
 * buscados. Se usa al añadir cartas a un mazo, para saber si hace falta
 * ofrecer "añadir a la colección" o "añadir a buscados".
 */
export class GetCardOwnershipUseCase {
  constructor(
    private readonly inventoryRepository: InventoryRepository,
    private readonly wishlistRepository: WishlistRepository,
  ) {}

  async execute(userId: string, oracleId: string): Promise<CardOwnership> {
    const [ownedQuantity, wishlistQuantity] = await Promise.all([
      this.inventoryRepository.sumQuantityByOracleId(userId, oracleId),
      this.wishlistRepository.sumQuantityByOracleId(userId, oracleId),
    ]);
    return { ownedQuantity, wishlistQuantity };
  }
}
