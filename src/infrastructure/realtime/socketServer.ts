import type { Server as HttpServer } from "node:http";
import { Server, Socket } from "socket.io";
import { ApplyMatchActionUseCase } from "../../application/match/ApplyMatchActionUseCase";
import { GetMatchStateUseCase } from "../../application/match/GetMatchStateUseCase";
import { TokenService } from "../../domain/auth/TokenService";
import { matchActionSchema } from "../../shared/validation/matchActionSchema";
import { serializeMatchView } from "../http/serializers";
import { MatchBroadcaster } from "./MatchBroadcaster";

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Error desconocido";
}

/**
 * Capa de tiempo real por encima de la misma API de partidas: un socket autenticado
 * puede unirse a la "sala" de una partida (para recibir su estado en vivo) y mandar
 * acciones sin tener que hacer polling a GET /matches/:id. La autoridad sigue siendo
 * la misma (ApplyMatchActionUseCase) — el socket es solo otro transporte hacia los
 * mismos casos de uso que ya usa el controller HTTP.
 */
export function createSocketServer(
  httpServer: HttpServer,
  tokenService: TokenService,
  applyMatchActionUseCase: ApplyMatchActionUseCase,
  getMatchStateUseCase: GetMatchStateUseCase,
  broadcaster: MatchBroadcaster,
): Server {
  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    const userId = token ? tokenService.verify(token) : null;
    if (!userId) {
      next(new Error("UNAUTHORIZED"));
      return;
    }
    socket.data.userId = userId;
    next();
  });

  io.on("connection", (socket: Socket) => {
    const userId = socket.data.userId as string;

    socket.on("match:join", async (payload: unknown) => {
      const matchId = typeof payload === "object" && payload && "matchId" in payload ? String((payload as { matchId: unknown }).matchId) : null;
      if (!matchId) {
        socket.emit("match:error", { message: "Falta matchId" });
        return;
      }
      try {
        const view = await getMatchStateUseCase.execute({ matchId, userId });
        socket.join(broadcaster.matchRoom(matchId));
        socket.emit("match:state", serializeMatchView(view));
      } catch (err) {
        socket.emit("match:error", { message: errorMessage(err) });
      }
    });

    socket.on("match:leave", (payload: unknown) => {
      const matchId = typeof payload === "object" && payload && "matchId" in payload ? String((payload as { matchId: unknown }).matchId) : null;
      if (matchId) socket.leave(broadcaster.matchRoom(matchId));
    });

    socket.on("match:action", async (payload: unknown) => {
      const body = payload as { matchId?: unknown; action?: unknown } | null;
      const matchId = body && typeof body.matchId === "string" ? body.matchId : null;
      if (!matchId) {
        socket.emit("match:error", { message: "Falta matchId" });
        return;
      }
      const parsed = matchActionSchema.safeParse(body?.action);
      if (!parsed.success) {
        socket.emit("match:error", { message: "Acción inválida" });
        return;
      }
      try {
        const { match } = await applyMatchActionUseCase.execute({ matchId, userId, action: parsed.data });
        await broadcaster.broadcastMatch(match);
      } catch (err) {
        socket.emit("match:error", { message: errorMessage(err) });
      }
    });
  });

  broadcaster.attach(io);
  return io;
}
