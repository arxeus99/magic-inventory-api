import { CardRepository } from "../../domain/catalog/CardRepository";
import { MatchRepository } from "../../domain/match/MatchRepository";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError";
import { hydrateZone, MatchCardInstanceView } from "./MatchView";

export interface PeekLibraryTopInput {
  matchId: string;
  userId: string;
  count: number;
}

/**
 * Mira las N cartas de arriba del propio mazo — SOLO lectura, no muta nada (la decisión
 * de dejarlas arriba/abajo/al cementerio se aplica después con la acción normal
 * "resolveLookAtTop"). No se emite por el broadcaster ni se guarda: es una consulta
 * privada del jugador que pregunta, nunca se revela a los demás.
 */
export class PeekLibraryTopUseCase {
  constructor(
    private readonly matchRepository: MatchRepository,
    private readonly cardRepository: CardRepository,
  ) {}

  async execute(input: PeekLibraryTopInput): Promise<MatchCardInstanceView[]> {
    const match = await this.matchRepository.findById(input.matchId);
    const player = match?.findPlayer(input.userId);
    if (!match || !player) {
      throw new NotFoundError(`No se encontró la partida ${input.matchId}`);
    }
    if (match.status !== "active") {
      throw new ConflictError("La partida todavía no ha empezado", "MATCH_NOT_ACTIVE");
    }

    const count = Math.max(1, Math.min(input.count, player.state.zones.library.length));
    const top = player.state.zones.library.slice(0, count);
    const cards = await this.cardRepository.findByIds(top.map((c) => c.cardId));
    const cardsById = new Map(cards.map((c) => [c.id, c]));
    return hydrateZone(top, cardsById);
  }
}
