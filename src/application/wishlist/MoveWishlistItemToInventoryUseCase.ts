import { InventoryItem } from "../../domain/inventory/InventoryItem";
import { InventoryRepository } from "../../domain/inventory/InventoryRepository";
import { WishlistRepository } from "../../domain/wishlist/WishlistRepository";
import { NotFoundError } from "../../shared/errors/AppError";

/** Cuando por fin consigues una carta que buscabas: la pasa de "buscados" a la colección. */
export class MoveWishlistItemToInventoryUseCase {
  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly inventoryRepository: InventoryRepository,
  ) {}

  async execute(wishlistItemId: string, userId: string): Promise<InventoryItem> {
    const wishlistItem = await this.wishlistRepository.findById(wishlistItemId);
    if (!wishlistItem || wishlistItem.userId !== userId) {
      throw new NotFoundError(`No se encontró el ítem de buscados ${wishlistItemId}`);
    }

    const existing = await this.inventoryRepository.findMatching(
      userId,
      wishlistItem.cardId,
      wishlistItem.foil,
      "NM",
      "en",
    );

    let inventoryItem: InventoryItem;
    if (existing) {
      existing.changeQuantity(existing.quantity + wishlistItem.quantity);
      inventoryItem = await this.inventoryRepository.save(existing);
    } else {
      inventoryItem = await this.inventoryRepository.save(
        InventoryItem.create({
          userId,
          cardId: wishlistItem.cardId,
          quantity: wishlistItem.quantity,
          foil: wishlistItem.foil,
          condition: "NM",
          language: "en",
          notes: wishlistItem.notes,
          acquiredAt: new Date(),
          acquiredPriceUsd: null,
        }),
      );
    }

    await this.wishlistRepository.delete(wishlistItemId);
    return inventoryItem;
  }
}
