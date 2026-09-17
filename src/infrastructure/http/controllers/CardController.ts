import { Request, Response } from "express";
import { z } from "zod";
import { AutocompleteCardsUseCase } from "../../../application/catalog/AutocompleteCardsUseCase";
import { GetCardDetailUseCase } from "../../../application/catalog/GetCardDetailUseCase";
import { GetCardOwnershipUseCase } from "../../../application/catalog/GetCardOwnershipUseCase";
import { GetPriceHistoryUseCase } from "../../../application/catalog/GetPriceHistoryUseCase";
import { IdentifyCardUseCase } from "../../../application/catalog/IdentifyCardUseCase";
import { ListCardPrintingsUseCase } from "../../../application/catalog/ListCardPrintingsUseCase";
import { RecognizeCardFromImageUseCase } from "../../../application/catalog/RecognizeCardFromImageUseCase";
import { SearchCardsUseCase } from "../../../application/catalog/SearchCardsUseCase";
import { isManaColor } from "../../../domain/catalog/ManaColor";
import { ValidationError } from "../../../shared/errors/AppError";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeCard, serializePriceSnapshot } from "../serializers";

const identifySchema = z.object({
  ocrText: z.string().min(1),
  setCodeHint: z.string().optional(),
  maxCandidates: z.number().int().positive().max(10).optional(),
});

const searchQuerySchema = z.object({
  name: z.string().optional(),
  colors: z.string().optional(),
  rarity: z.string().optional(),
  setCode: z.string().optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
  offset: z.coerce.number().int().nonnegative().optional(),
});

const priceHistoryQuerySchema = z.object({
  days: z.coerce.number().int().positive().max(365).optional(),
});

const printingsQuerySchema = z.object({
  name: z.string().min(1),
});

const autocompleteQuerySchema = z.object({
  q: z.string().min(2),
  limit: z.coerce.number().int().positive().max(15).optional(),
});

export class CardController {
  constructor(
    private readonly identifyCardUseCase: IdentifyCardUseCase,
    private readonly searchCardsUseCase: SearchCardsUseCase,
    private readonly getCardDetailUseCase: GetCardDetailUseCase,
    private readonly getPriceHistoryUseCase: GetPriceHistoryUseCase,
    private readonly listCardPrintingsUseCase: ListCardPrintingsUseCase,
    private readonly getCardOwnershipUseCase: GetCardOwnershipUseCase,
    private readonly autocompleteCardsUseCase: AutocompleteCardsUseCase,
    private readonly recognizeCardFromImageUseCase: RecognizeCardFromImageUseCase,
  ) {}

  identify = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(identifySchema, req.body);
    const result = await this.identifyCardUseCase.execute(input);
    res.json({
      candidates: result.candidates.map((c) => ({
        card: serializeCard(c.card),
        latestPrice: serializePriceSnapshot(c.latestPrice),
        confidence: c.confidence,
      })),
    });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(searchQuerySchema, req.query);
    const colors = query.colors
      ?.split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(isManaColor);

    const cards = await this.searchCardsUseCase.execute({
      name: query.name,
      colors,
      rarity: query.rarity,
      setCode: query.setCode,
      limit: query.limit,
      offset: query.offset,
    });

    res.json({ cards: cards.map(serializeCard) });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const detail = await this.getCardDetailUseCase.execute(req.params.id);
    res.json({ card: serializeCard(detail.card), latestPrice: serializePriceSnapshot(detail.latestPrice) });
  };

  priceHistory = async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(priceHistoryQuerySchema, req.query);
    const history = await this.getPriceHistoryUseCase.execute({ cardId: req.params.id, days: query.days });
    res.json({ history: history.map(serializePriceSnapshot) });
  };

  listPrintings = async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(printingsQuerySchema, req.query);
    const printings = await this.listCardPrintingsUseCase.execute(query.name);
    res.json({
      printings: printings.map((p) => ({
        card: serializeCard(p.card),
        latestPrice: serializePriceSnapshot(p.latestPrice),
      })),
    });
  };

  getOwnership = async (req: Request, res: Response): Promise<void> => {
    const ownership = await this.getCardOwnershipUseCase.execute(req.userId!, req.params.oracleId);
    res.json(ownership);
  };

  autocomplete = async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(autocompleteQuerySchema, req.query);
    const cards = await this.autocompleteCardsUseCase.execute({ query: query.q, limit: query.limit });
    res.json({ cards: cards.map(serializeCard) });
  };

  recognize = async (req: Request, res: Response): Promise<void> => {
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) {
      throw new ValidationError("Falta la imagen (campo 'image')");
    }
    const result = await this.recognizeCardFromImageUseCase.execute({ imageBuffer: file.buffer });
    res.json({
      candidates: result.candidates.map((c) => ({
        card: serializeCard(c.card),
        latestPrice: serializePriceSnapshot(c.latestPrice),
        confidence: c.confidence,
      })),
    });
  };
}
