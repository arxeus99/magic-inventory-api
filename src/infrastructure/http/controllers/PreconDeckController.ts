import { Request, Response } from "express";
import { z } from "zod";
import { GetPreconDeckDetailUseCase } from "../../../application/precon/GetPreconDeckDetailUseCase";
import { ImportPreconDeckUseCase } from "../../../application/precon/ImportPreconDeckUseCase";
import { SearchPreconDecksUseCase } from "../../../application/precon/SearchPreconDecksUseCase";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializePreconDeckDetail, serializePreconDeckSummary } from "../serializers";

const searchQuerySchema = z.object({
  q: z.string().min(1),
});

const importSchema = z.object({
  deckName: z.string().min(1).optional(),
});

export class PreconDeckController {
  constructor(
    private readonly searchPreconDecksUseCase: SearchPreconDecksUseCase,
    private readonly getPreconDeckDetailUseCase: GetPreconDeckDetailUseCase,
    private readonly importPreconDeckUseCase: ImportPreconDeckUseCase,
  ) {}

  search = async (req: Request, res: Response): Promise<void> => {
    const query = parseOrThrow(searchQuerySchema, req.query);
    const decks = await this.searchPreconDecksUseCase.execute(query.q);
    res.json({ decks: decks.map(serializePreconDeckSummary) });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const deck = await this.getPreconDeckDetailUseCase.execute(req.params.id);
    res.json(serializePreconDeckDetail(deck));
  };

  import = async (req: Request, res: Response): Promise<void> => {
    const body = parseOrThrow(importSchema, req.body);
    const result = await this.importPreconDeckUseCase.execute({
      preconDeckId: req.params.id,
      userId: req.userId!,
      deckName: body.deckName,
    });
    res.status(201).json(result);
  };
}
