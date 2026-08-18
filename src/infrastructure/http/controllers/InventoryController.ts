import { Request, Response } from "express";
import { z } from "zod";
import { AddInventoryItemUseCase } from "../../../application/inventory/AddInventoryItemUseCase";
import { GetInventoryValueUseCase } from "../../../application/inventory/GetInventoryValueUseCase";
import { ListInventoryUseCase } from "../../../application/inventory/ListInventoryUseCase";
import { ListInventorySetsUseCase } from "../../../application/inventory/ListInventorySetsUseCase";
import { RemoveInventoryItemUseCase } from "../../../application/inventory/RemoveInventoryItemUseCase";
import { UpdateInventoryItemUseCase } from "../../../application/inventory/UpdateInventoryItemUseCase";
import { CARD_CONDITIONS } from "../../../domain/inventory/CardCondition";
import { isManaColor } from "../../../domain/catalog/ManaColor";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeInventoryItem, serializeInventoryItemView } from "../serializers";

const addSchema = z.object({
  cardId: z.string().min(1),
  quantity: z.number().int().positive().optional(),
  foil: z.boolean().optional(),
  condition: z.enum(CARD_CONDITIONS).optional(),
  language: z.string().optional(),
  notes: z.string().optional(),
  acquiredAt: z.coerce.date().optional(),
  acquiredPriceUsd: z.number().nonnegative().optional(),
});

const updateSchema = z.object({
  cardId: z.string().min(1).optional(),
  quantity: z.number().int().positive().optional(),
  condition: z.enum(CARD_CONDITIONS).optional(),
  notes: z.string().nullable().optional(),
});

const listQuerySchema = z.object({
  name: z.string().optional(),
  colors: z.string().optional(),
  rarity: z.string().optional(),
  setCode: z.string().optional(),
  sortBy: z.enum(["name", "color", "rarity", "setCode", "createdAt"]).optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
  limit: z.coerce.number().int().positive().max(500).optional(),
  offset: z.coerce.number().int().nonnegative().optional(),
});

export class InventoryController {
  constructor(
    private readonly addInventoryItemUseCase: AddInventoryItemUseCase,
    private readonly listInventoryUseCase: ListInventoryUseCase,
    private readonly updateInventoryItemUseCase: UpdateInventoryItemUseCase,
    private readonly removeInventoryItemUseCase: RemoveInventoryItemUseCase,
    private readonly getInventoryValueUseCase: GetInventoryValueUseCase,
    private readonly listInventorySetsUseCase: ListInventorySetsUseCase,
  ) {}

  add = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(addSchema, req.body);
    const item = await this.addInventoryItemUseCase.execute({ ...input, userId: req.userId! });
    res.status(201).json({ item: serializeInventoryItem(item) });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(listQuerySchema, req.query);
    const colors = query.colors
      ?.split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(isManaColor);

    const { items, total } = await this.listInventoryUseCase.execute({
      userId: req.userId!,
      name: query.name,
      colors,
      rarity: query.rarity,
      setCode: query.setCode,
      sortBy: query.sortBy,
      sortDir: query.sortDir,
      limit: query.limit,
      offset: query.offset,
    });

    res.json({ items: items.map(serializeInventoryItemView), total });
  };

  sets = async (req: Request, res: Response): Promise<void> => {
    const sets = await this.listInventorySetsUseCase.execute(req.userId!);
    res.json({ sets });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const body = parseOrThrow(updateSchema, req.body);
    const item = await this.updateInventoryItemUseCase.execute({
      id: req.params.id,
      userId: req.userId!,
      ...body,
    });
    res.json({ item: serializeInventoryItem(item) });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.removeInventoryItemUseCase.execute(req.params.id, req.userId!);
    res.status(204).send();
  };

  value = async (req: Request, res: Response): Promise<void> => {
    const result = await this.getInventoryValueUseCase.execute(req.userId!);
    res.json(result);
  };
}
