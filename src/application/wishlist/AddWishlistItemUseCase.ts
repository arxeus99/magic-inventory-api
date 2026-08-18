import { CardCatalogService } from "../catalog/CardCatalogService";
import { WishlistItem } from "../../domain/wishlist/WishlistItem";
import { WishlistRepository } from "../../domain/wishlist/WishlistRepository";
import { NotFoundError, ValidationError } from "../../shared/errors/AppError";

export interface AddWishlistItemInput {
  userId: string;
  cardId: string;
  quantity?: number;
  foil?: boolean;
  notes?: string;
}

export class AddWishlistItemUseCase {
  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly catalogService: CardCatalogService,
  ) {}

  async execute(input: AddWishlistItemInput): Promise<WishlistItem> {
    const quantity = input.quantity ?? 1;
    if (quantity < 1) {
      throw new ValidationError("quantity debe ser al menos 1");
    }

    const card = await this.catalogService.getOrFetchById(input.cardId);
    if (!card) {
      throw new NotFoundError(`No se encontró la carta ${input.cardId}`);
    }

    const existing = await this.wishlistRepository.findByCardId(input.userId, card.id);
    if (existing) {
      existing.changeQuantity(existing.quantity + quantity);
      return this.wishlistRepository.save(existing);
    }

    const item = WishlistItem.create({
      userId: input.userId,
      cardId: card.id,
      quantity,
      foil: input.foil ?? false,
      notes: input.notes ?? null,
    });
    return this.wishlistRepository.save(item);
  }
}
