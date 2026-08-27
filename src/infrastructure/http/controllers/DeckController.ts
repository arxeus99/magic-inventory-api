import { Request, Response } from "express";
import { z } from "zod";
import { AddCardToDeckUseCase } from "../../../application/deck/AddCardToDeckUseCase";
import { CreateDeckUseCase } from "../../../application/deck/CreateDeckUseCase";
import { DeleteDeckUseCase } from "../../../application/deck/DeleteDeckUseCase";
import { GetDeckDetailUseCase } from "../../../application/deck/GetDeckDetailUseCase";
import { GetDeckTokensUseCase } from "../../../application/deck/GetDeckTokensUseCase";
import { ListDecksUseCase } from "../../../application/deck/ListDecksUseCase";
import { RemoveCardFromDeckUseCase } from "../../../application/deck/RemoveCardFromDeckUseCase";
import { SetDeckCardQuantityUseCase } from "../../../application/deck/SetDeckCardQuantityUseCase";
import { UpdateDeckUseCase } from "../../../application/deck/UpdateDeckUseCase";
import { GetPreconDiffUseCase } from "../../../application/precon/GetPreconDiffUseCase";
import { DECK_FORMATS } from "../../../domain/deck/DeckFormat";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeCard, serializeDeck, serializeDeckDetail, serializeDeckSummary, serializePreconDiff } from "../serializers";

const createSchema = z.object({
  name: z.string().min(1),
  format: z.enum(DECK_FORMATS),
  coverCardId: z.string().min(1).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  commanderCardId: z.string().min(1).nullable().optional(),
  coverCardId: z.string().min(1).nullable().optional(),
});

const addCardSchema = z.object({
  cardId: z.string().min(1),
  quantity: z.number().int().positive().optional(),
});

const setQuantitySchema = z.object({
  quantity: z.number().int().positive(),
});

export class DeckController {
  constructor(
    private readonly createDeckUseCase: CreateDeckUseCase,
    private readonly listDecksUseCase: ListDecksUseCase,
    private readonly getDeckDetailUseCase: GetDeckDetailUseCase,
    private readonly updateDeckUseCase: UpdateDeckUseCase,
    private readonly deleteDeckUseCase: DeleteDeckUseCase,
    private readonly addCardToDeckUseCase: AddCardToDeckUseCase,
    private readonly setDeckCardQuantityUseCase: SetDeckCardQuantityUseCase,
    private readonly removeCardFromDeckUseCase: RemoveCardFromDeckUseCase,
    private readonly getPreconDiffUseCase: GetPreconDiffUseCase,
    private readonly getDeckTokensUseCase: GetDeckTokensUseCase,
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(createSchema, req.body);
    const deck = await this.createDeckUseCase.execute({ ...input, userId: req.userId! });
    res.status(201).json({ deck: serializeDeck(deck) });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const decks = await this.listDecksUseCase.execute(req.userId!);
    res.json({ decks: decks.map(serializeDeckSummary) });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.getDeckDetailUseCase.execute(req.params.id, req.userId!);
    res.json(serializeDeckDetail(detail));
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const body = parseOrThrow(updateSchema, req.body);
    const deck = await this.updateDeckUseCase.execute({ deckId: req.params.id, userId: req.userId!, ...body });
    res.json({ deck: serializeDeck(deck) });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.deleteDeckUseCase.execute(req.params.id, req.userId!);
    res.status(204).send();
  };

  addCard = async (req: Request, res: Response): Promise<void> => {
    const body = parseOrThrow(addCardSchema, req.body);
    await this.addCardToDeckUseCase.execute({ deckId: req.params.id, userId: req.userId!, ...body });
    const detail = await this.getDeckDetailUseCase.execute(req.params.id, req.userId!);
    res.status(201).json(serializeDeckDetail(detail));
  };

  setCardQuantity = async (req: Request, res: Response): Promise<void> => {
    const body = parseOrThrow(setQuantitySchema, req.body);
    await this.setDeckCardQuantityUseCase.execute({
      deckId: req.params.id,
      userId: req.userId!,
      cardId: req.params.cardId,
      quantity: body.quantity,
    });
    const detail = await this.getDeckDetailUseCase.execute(req.params.id, req.userId!);
    res.json(serializeDeckDetail(detail));
  };

  removeCard = async (req: Request, res: Response): Promise<void> => {
    await this.removeCardFromDeckUseCase.execute(req.params.id, req.params.cardId, req.userId!);
    const detail = await this.getDeckDetailUseCase.execute(req.params.id, req.userId!);
    res.json(serializeDeckDetail(detail));
  };

  getPreconDiff = async (req: Request, res: Response): Promise<void> => {
    const result = await this.getPreconDiffUseCase.execute(req.params.id, req.userId!);
    res.json(serializePreconDiff(result));
  };

  getTokens = async (req: Request, res: Response): Promise<void> => {
    const tokens = await this.getDeckTokensUseCase.execute(req.params.id, req.userId!);
    res.json({ tokens: tokens.map(serializeCard) });
  };
}
