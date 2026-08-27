import { UserRepository } from "../../domain/auth/UserRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { MatchRepository } from "../../domain/match/MatchRepository";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError";
import { assembleMatchView, MatchView } from "./MatchView";

export interface StartMatchInput {
  matchId: string;
  userId: string;
}

export class StartMatchUseCase {
  constructor(
    private readonly matchRepository: MatchRepository,
    private readonly cardRepository: CardRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(input: StartMatchInput): Promise<MatchView> {
    const match = await this.matchRepository.findById(input.matchId);
    if (!match) {
      throw new NotFoundError(`No se encontró la partida ${input.matchId}`);
    }
    if (match.hostUserId !== input.userId) {
      throw new ConflictError("Solo el anfitrión puede empezar la partida", "NOT_HOST");
    }
    if (match.status !== "waiting") {
      throw new ConflictError("Esta partida ya ha empezado", "MATCH_ALREADY_STARTED");
    }
    if (match.players.length < 2) {
      throw new ConflictError("Hacen falta al menos 2 jugadores para empezar", "NOT_ENOUGH_PLAYERS");
    }

    match.start();
    const saved = await this.matchRepository.save(match);
    return assembleMatchView(saved, input.userId, this.cardRepository, this.userRepository);
  }
}
