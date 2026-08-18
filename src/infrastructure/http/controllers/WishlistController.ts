import { Request, Response } from "express";
import { z } from "zod";
import { AddWishlistItemUseCase } from "../../../application/wishlist/AddWishlistItemUseCase";
import { ListWishlistUseCase } from "../../../application/wishlist/ListWishlistUseCase";
import { MoveWishlistItemToInventoryUseCase } from "../../../application/wishlist/MoveWishlistItemToInventoryUseCase";
import { RemoveWishlistItemUseCase } from "../../../application/wishlist/RemoveWishlistItemUseCase";
import { UpdateWishlistItemUseCase } from "../../../application/wishlist/UpdateWishlistItemUseCase";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeInventoryItem, serializeWishlistItem, serializeWishlistItemView } from "../serializers";

const addSchema = z.object({
  cardId: z.string().min(1),
  quantity: z.number().int().positive().optional(),
  foil: z.boolean().optional(),
  notes: z.string().optional(),
});

const updateSchema = z.object({
  quantity: z.number().int().positive().optional(),
  notes: z.string().nullable().optional(),
});

export class WishlistController {
  constructor(
    private readonly addWishlistItemUseCase: AddWishlistItemUseCase,
    private readonly listWishlistUseCase: ListWishlistUseCase,
    private readonly updateWishlistItemUseCase: UpdateWishlistItemUseCase,
    private readonly removeWishlistItemUseCase: RemoveWishlistItemUseCase,
    private readonly moveWishlistItemToInventoryUseCase: MoveWishlistItemToInventoryUseCase,
  ) {}

  add = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(addSchema, req.body);
    const item = await this.addWishlistItemUseCase.execute({ ...input, userId: req.userId! });
    res.status(201).json({ item: serializeWishlistItem(item) });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const views = await this.listWishlistUseCase.execute(req.userId!);
    res.json({ items: views.map(serializeWishlistItemView) });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const body = parseOrThrow(updateSchema, req.body);
    const item = await this.updateWishlistItemUseCase.execute({ id: req.params.id, userId: req.userId!, ...body });
    res.json({ item: serializeWishlistItem(item) });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.removeWishlistItemUseCase.execute(req.params.id, req.userId!);
    res.status(204).send();
  };

  moveToInventory = async (req: Request, res: Response): Promise<void> => {
    const inventoryItem = await this.moveWishlistItemToInventoryUseCase.execute(req.params.id, req.userId!);
    res.status(201).json({ item: serializeInventoryItem(inventoryItem) });
  };
}
