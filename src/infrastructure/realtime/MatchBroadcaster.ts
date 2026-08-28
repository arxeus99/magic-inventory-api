import type { Server } from "socket.io";
import { GetMatchStateUseCase } from "../../application/match/GetMatchStateUseCase";
import { serializeMatchView } from "../http/serializers";

/**
 * Empuja el estado de una partida a todos sus jugadores conectados por socket, cada
 * uno con SU PROPIA vista (nunca la misma para todos: la mano de cada jugador solo la
 * ve él). Se usa tanto tras una acción llegada por socket como tras una mutación por
 * REST (crear/unirse/empezar/actuar) — así da igual qué transporte usó cada cliente,
 * todos los conectados a la partida se enteran igual.
 *
 * `io` se inyecta después de construir (`attach`) porque el servidor de sockets se
 * levanta envolviendo el mismo servidor HTTP que ya usan los controllers, y este
 * objeto tiene que existir antes para poder pasárselo al MatchController.
 */
export class MatchBroadcaster {
  private io: Server | null = null;

  constructor(private readonly getMatchStateUseCase: GetMatchStateUseCase) {}

  attach(io: Server): void {
    this.io = io;
  }

  matchRoom(matchId: string): string {
    return `match:${matchId}`;
  }

  async broadcastMatchState(matchId: string): Promise<void> {
    if (!this.io) return;
    const sockets = await this.io.in(this.matchRoom(matchId)).fetchSockets();
    await Promise.all(
      sockets.map(async (socket) => {
        const userId = socket.data.userId as string | undefined;
        if (!userId) return;
        try {
          const view = await this.getMatchStateUseCase.execute({ matchId, userId });
          socket.emit("match:state", serializeMatchView(view));
        } catch {
          // El jugador ya no participa en la partida (no debería pasar) — no rompemos el resto del broadcast.
        }
      }),
    );
  }
}
