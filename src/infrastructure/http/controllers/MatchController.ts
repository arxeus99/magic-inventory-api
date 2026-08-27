import { Request, Response } from "express";
import { z } from "zod";
import { ApplyMatchActionUseCase } from "../../../application/match/ApplyMatchActionUseCase";
import { CreateMatchUseCase } from "../../../application/match/CreateMatchUseCase";
import { GetMatchStateUseCase } from "../../../application/match/GetMatchStateUseCase";
import { JoinMatchUseCase } from "../../../application/match/JoinMatchUseCase";
import { StartMatchUseCase } from "../../../application/match/StartMatchUseCase";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeMatchView } from "../serializers";

const createSchema = z.object({
  deckId: z.string().min(1),
});

const joinSchema = z.object({
  code: z.string().min(1),
  deckId: z.string().min(1),
});

const zoneNameSchema = z.enum(["library", "hand", "battlefield", "graveyard", "exile", "command"]);
const positionSchema = z.object({ x: z.number(), y: z.number() });

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("draw"), count: z.number().int().positive().optional() }),
  z.object({ type: z.literal("mulligan") }),
  z.object({
    type: z.literal("move"),
    instanceId: z.string().min(1),
    from: zoneNameSchema,
    to: zoneNameSchema,
    toTop: z.boolean().optional(),
    position: positionSchema.optional(),
  }),
  z.object({ type: z.literal("toggleTap"), instanceId: z.string().min(1) }),
  z.object({ type: z.literal("untapAll") }),
  z.object({ type: z.literal("shuffleLibrary") }),
  z.object({ type: z.literal("lifeDelta"), amount: z.number().int() }),
  z.object({ type: z.literal("nextTurn") }),
  z.object({
    type: z.literal("adjustCounter"),
    instanceId: z.string().min(1),
    kind: z.enum(["plusOne", "generic"]),
    delta: z.number().int(),
  }),
  z.object({ type: z.literal("reposition"), instanceId: z.string().min(1), x: z.number(), y: z.number() }),
  z.object({
    type: z.literal("resolveLookAtTop"),
    peekedIds: z.array(z.string().min(1)),
    decisions: z.record(z.enum(["top", "bottom", "graveyard"])),
  }),
]);

const actionBodySchema = z.object({ action: actionSchema });

export class MatchController {
  constructor(
    private readonly createMatchUseCase: CreateMatchUseCase,
    private readonly joinMatchUseCase: JoinMatchUseCase,
    private readonly startMatchUseCase: StartMatchUseCase,
    private readonly getMatchStateUseCase: GetMatchStateUseCase,
    private readonly applyMatchActionUseCase: ApplyMatchActionUseCase,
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
  };

  start = async (req: Request, res: Response): Promise<void> => {
    const view = await this.startMatchUseCase.execute({ matchId: req.params.id, userId: req.userId! });
    res.json({ match: serializeMatchView(view) });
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
  };
}
