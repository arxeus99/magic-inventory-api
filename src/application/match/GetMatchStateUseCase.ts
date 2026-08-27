import { UserRepository } from "../../domain/auth/UserRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { MatchRepository } from "../../domain/match/MatchRepository";
import { NotFoundError } from "../../shared/errors/AppError";
import { assembleMatchView, MatchView } from "./MatchView";

export interface GetMatchStateInput {
  matchId: string;
  userId: string;
}

export class GetMatchStateUseCase {
  constructor(
    private readonly matchRepository: MatchRepository,
    private readonly cardRepository: CardRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(input: GetMatchStateInput): Promise<MatchView> {
    const match = await this.matchRepository.findById(input.matchId);
    // Mismo mensaje tanto si la partida no existe como si el usuario no participa en
    // ella — no revelamos si una partida ajena existe.
    if (!match || !match.findPlayer(input.userId)) {
      throw new NotFoundError(`No se encontró la partida ${input.matchId}`);
    }
    return assembleMatchView(match, input.userId, this.cardRepository, this.userRepository);
  }
}
