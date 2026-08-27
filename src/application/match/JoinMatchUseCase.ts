import { UserRepository } from "../../domain/auth/UserRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { maxPlayersFor } from "../../domain/match/Match";
import { buildInitialPlayerState } from "../../domain/match/MatchPlayerState";
import { MatchRepository } from "../../domain/match/MatchRepository";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError";
import { assembleMatchView, MatchView } from "./MatchView";

export interface JoinMatchInput {
  code: string;
  userId: string;
  deckId: string;
}

function startingLifeFor(format: string): number {
  return format === "commander" ? 40 : 20;
}

export class JoinMatchUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly matchRepository: MatchRepository,
    private readonly cardRepository: CardRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(input: JoinMatchInput): Promise<MatchView> {
    const match = await this.matchRepository.findByCode(input.code.toUpperCase());
    if (!match) {
      throw new NotFoundError(`No se encontró ninguna partida con el código ${input.code}`);
    }
    if (match.status !== "waiting") {
      throw new ConflictError("Esta partida ya ha empezado", "MATCH_ALREADY_STARTED");
    }
    if (match.findPlayer(input.userId)) {
      throw new ConflictError("Ya estás en esta partida", "ALREADY_JOINED");
    }
    if (match.isFull()) {
      throw new ConflictError(`Esta partida ya tiene el máximo de ${maxPlayersFor(match.format)} jugadores`, "MATCH_FULL");
    }

    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck || deck.userId !== input.userId) {
      throw new NotFoundError(`No se encontró el mazo ${input.deckId}`);
    }
    if (deck.format !== match.format) {
      throw new ConflictError(
        `Esta partida es de formato "${match.format}"; el mazo elegido es de formato "${deck.format}"`,
        "FORMAT_MISMATCH",
      );
    }

    const initialState = buildInitialPlayerState({
      entries: deck.entries,
      commanderCardId: deck.commanderCardId,
      startingLife: startingLifeFor(match.format),
    });

    match.addPlayer(input.userId, input.deckId, initialState);
    const saved = await this.matchRepository.save(match);
    return assembleMatchView(saved, input.userId, this.cardRepository, this.userRepository);
  }
}
