import type { Server } from "socket.io";
import { UserRepository } from "../../domain/auth/UserRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { assembleAllMatchViews } from "../../application/match/MatchView";
import { Match } from "../../domain/match/Match";
import { MatchRepository } from "../../domain/match/MatchRepository";
import { serializeMatchView } from "../http/serializers";

/**
 * Empuja el estado de una partida a todos sus jugadores conectados por socket, cada
 * uno con SU PROPIA vista (nunca la misma para todos: la mano de cada jugador solo la
 * ve él). Se usa tanto tras una acción llegada por socket como tras una mutación por
 * REST (crear/unirse/empezar/actuar) — así da igual qué transporte usó cada cliente,
 * todos los conectados a la partida se enteran igual.
 *
 * Carga la partida y ensambla las vistas de TODOS los jugadores en un solo pase
 * (`assembleAllMatchViews`) antes de recorrer los sockets conectados: antes se volvía a
 * pedir la partida entera a la base de datos una vez POR CADA jugador conectado, lo que
 * hacía que cada acción se sintiera lenta según crecía la partida. Ahora son solo 3
 * vueltas a la base de datos (partida, cartas, usuarios) sin importar cuánta gente esté
 * conectada.
 *
 * `io` se inyecta después de construir (`attach`) porque el servidor de sockets se
 * levanta envolviendo el mismo servidor HTTP que ya usan los controllers, y este
 * objeto tiene que existir antes para poder pasárselo al MatchController.
 */
export class MatchBroadcaster {
  private io: Server | null = null;

  constructor(
    private readonly matchRepository: MatchRepository,
    private readonly cardRepository: CardRepository,
    private readonly userRepository: UserRepository,
  ) {}

  attach(io: Server): void {
    this.io = io;
  }

  matchRoom(matchId: string): string {
    return `match:${matchId}`;
  }

  async broadcastMatchState(matchId: string): Promise<void> {
    const match = await this.matchRepository.findById(matchId);
    if (match) await this.broadcastMatch(match);
  }

  /** Igual que `broadcastMatchState`, pero para cuando quien llama ya tiene la partida recién
   * guardada a mano (p.ej. justo después de aplicar una acción) — se ahorra volver a pedirla. */
  async broadcastMatch(match: Match): Promise<void> {
    if (!this.io) return;
    const sockets = await this.io.in(this.matchRoom(match.id as string)).fetchSockets();
    if (sockets.length === 0) return;

    const viewsByUserId = await assembleAllMatchViews(match, this.cardRepository, this.userRepository);

    for (const socket of sockets) {
      const userId = socket.data.userId as string | undefined;
      const view = userId ? viewsByUserId.get(userId) : undefined;
      if (view) socket.emit("match:state", serializeMatchView(view));
    }
  }
}
