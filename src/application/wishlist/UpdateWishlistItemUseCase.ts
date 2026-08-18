import { WishlistItem } from "../../domain/wishlist/WishlistItem";
import { WishlistRepository } from "../../domain/wishlist/WishlistRepository";
import { NotFoundError } from "../../shared/errors/AppError";

export interface UpdateWishlistItemInput {
  id: string;
  userId: string;
  quantity?: number;
  notes?: string | null;
}

export class UpdateWishlistItemUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(input: UpdateWishlistItemInput): Promise<WishlistItem> {
    const item = await this.wishlistRepository.findById(input.id);
    if (!item || item.userId !== input.userId) {
      throw new NotFoundError(`No se encontró el ítem de buscados ${input.id}`);
    }

    if (input.quantity !== undefined) item.changeQuantity(input.quantity);
    if (input.notes !== undefined) item.changeNotes(input.notes);

    return this.wishlistRepository.save(item);
  }
}
