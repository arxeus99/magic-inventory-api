import { UserRepository } from "../../domain/auth/UserRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { DeckRepository } from "../../domain/deck/DeckRepository";
import { Match } from "../../domain/match/Match";
import { buildInitialPlayerState } from "../../domain/match/MatchPlayerState";
import { MatchRepository } from "../../domain/match/MatchRepository";
import { NotFoundError } from "../../shared/errors/AppError";
import { assembleMatchView, MatchView } from "./MatchView";

export interface CreateMatchInput {
  hostUserId: string;
  deckId: string;
}

// Sin caracteres ambiguos (0/O, 1/I/L) para que el código se pueda dictar/teclear sin lío.
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;
const MAX_CODE_ATTEMPTS = 5;

function generateCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function startingLifeFor(format: string): number {
  return format === "commander" ? 40 : 20;
}

export class CreateMatchUseCase {
  constructor(
    private readonly deckRepository: DeckRepository,
    private readonly matchRepository: MatchRepository,
    private readonly cardRepository: CardRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(input: CreateMatchInput): Promise<MatchView> {
    const deck = await this.deckRepository.findById(input.deckId);
    if (!deck || deck.userId !== input.hostUserId) {
      throw new NotFoundError(`No se encontró el mazo ${input.deckId}`);
    }

    const hostInitialState = buildInitialPlayerState({
      entries: deck.entries,
      commanderCardId: deck.commanderCardId,
      startingLife: startingLifeFor(deck.format),
    });

    let code = generateCode();
    for (let attempt = 1; attempt < MAX_CODE_ATTEMPTS && (await this.matchRepository.findByCode(code)); attempt++) {
      code = generateCode();
    }

    const match = Match.create({
      code,
      format: deck.format,
      hostUserId: input.hostUserId,
      hostDeckId: input.deckId,
      hostInitialState,
    });

    const saved = await this.matchRepository.save(match);
    return assembleMatchView(saved, input.hostUserId, this.cardRepository, this.userRepository);
  }
}
