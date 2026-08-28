import { UserRepository } from "../../domain/auth/UserRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { MatchAction } from "../../domain/match/MatchAction";
import { Match } from "../../domain/match/Match";
import { MatchRepository } from "../../domain/match/MatchRepository";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError";
import { assembleMatchView, MatchView } from "./MatchView";

export interface ApplyMatchActionInput {
  matchId: string;
  userId: string;
  action: MatchAction;
}

export interface ApplyMatchActionResult {
  /** La partida ya guardada — pásasela directo a MatchBroadcaster.broadcastMatch en vez de
   * dejar que la vuelva a pedir a la base de datos (esta acción es la ruta más caliente:
   * se dispara en cada jugada, robo, cambio de vida...). */
  match: Match;
  view: MatchView;
}

export class ApplyMatchActionUseCase {
  constructor(
    private readonly matchRepository: MatchRepository,
    private readonly cardRepository: CardRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(input: ApplyMatchActionInput): Promise<ApplyMatchActionResult> {
    const match = await this.matchRepository.findById(input.matchId);
    if (!match || !match.findPlayer(input.userId)) {
      throw new NotFoundError(`No se encontró la partida ${input.matchId}`);
    }
    if (match.status !== "active") {
      throw new ConflictError("La partida todavía no ha empezado", "MATCH_NOT_ACTIVE");
    }

    match.applyPlayerAction(input.userId, input.action);
    const saved = await this.matchRepository.save(match);

    const view = await assembleMatchView(saved, input.userId, this.cardRepository, this.userRepository);
    return { match: saved, view };
  }
}
