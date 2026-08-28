import { Request, Response } from "express";
import { z } from "zod";
import { ApplyMatchActionUseCase } from "../../../application/match/ApplyMatchActionUseCase";
import { CreateMatchUseCase } from "../../../application/match/CreateMatchUseCase";
import { GetMatchStateUseCase } from "../../../application/match/GetMatchStateUseCase";
import { JoinMatchUseCase } from "../../../application/match/JoinMatchUseCase";
import { StartMatchUseCase } from "../../../application/match/StartMatchUseCase";
import { MatchBroadcaster } from "../../realtime/MatchBroadcaster";
import { matchActionSchema } from "../../../shared/validation/matchActionSchema";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeMatchView } from "../serializers";

const createSchema = z.object({
  deckId: z.string().min(1),
});

const joinSchema = z.object({
  code: z.string().min(1),
  deckId: z.string().min(1),
});

const actionBodySchema = z.object({ action: matchActionSchema });

export class MatchController {
  constructor(
    private readonly createMatchUseCase: CreateMatchUseCase,
    private readonly joinMatchUseCase: JoinMatchUseCase,
    private readonly startMatchUseCase: StartMatchUseCase,
    private readonly getMatchStateUseCase: GetMatchStateUseCase,
    private readonly applyMatchActionUseCase: ApplyMatchActionUseCase,
    private readonly matchBroadcaster: MatchBroadcaster,
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(createSchema, req.body);
    const view = await this.createMatchUseCase.execute({ hostUserId: req.userId!, deckId: input.deckId });
    res.status(201).json({ match: serializeMatchView(view) });
  };

  join = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(joinSchema, req.body);
    const view = await this.joinMatchUseCase.execute({ code: input.code, userId: req.userId!, deckId: input.deckId });
    res.status(201).json({ match: serializeMatchView(view) });
    // El anfitrión puede ya estar conectado por socket esperando en el lobby.
    void this.matchBroadcaster.broadcastMatchState(view.id);
  };

  start = async (req: Request, res: Response): Promise<void> => {
    const view = await this.startMatchUseCase.execute({ matchId: req.params.id, userId: req.userId! });
    res.json({ match: serializeMatchView(view) });
    void this.matchBroadcaster.broadcastMatchState(view.id);
  };

  getState = async (req: Request, res: Response): Promise<void> => {
    const view = await this.getMatchStateUseCase.execute({ matchId: req.params.id, userId: req.userId! });
    res.json({ match: serializeMatchView(view) });
  };

  applyAction = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(actionBodySchema, req.body);
    const view = await this.applyMatchActionUseCase.execute({
      matchId: req.params.id,
      userId: req.userId!,
      action: input.action,
    });
    res.json({ match: serializeMatchView(view) });
    void this.matchBroadcaster.broadcastMatchState(view.id);
  };
}
