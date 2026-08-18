import { WishlistRepository } from "../../domain/wishlist/WishlistRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export class RemoveWishlistItemUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(id: string, userId: string): Promise<void> {
    const item = await this.wishlistRepository.findById(id);
    if (!item || item.userId !== userId) {
      throw new NotFoundError(`No se encontró el ítem de buscados ${id}`);
    }
    await this.wishlistRepository.delete(id);
  }
}
