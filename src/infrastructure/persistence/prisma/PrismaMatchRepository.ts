import { Match as PrismaMatchRow, MatchPlayer as PrismaMatchPlayerRow, Prisma, PrismaClient } from "@prisma/client";
import { isDeckFormat } from "../../../domain/deck/DeckFormat";
import { Match, MatchStatus } from "../../../domain/match/Match";
import { MatchRepository } from "../../../domain/match/MatchRepository";
import { MatchPlayerState } from "../../../domain/match/MatchPlayerState";

type MatchRowWithPlayers = PrismaMatchRow & { players: PrismaMatchPlayerRow[] };

function isMatchStatus(value: string): value is MatchStatus {
  return value === "waiting" || value === "active" || value === "finished";
}

function toDomain(row: MatchRowWithPlayers): Match {
  if (!isDeckFormat(row.format)) {
    throw new Error(`Formato de partida inválido en base de datos: ${row.format}`);
  }
  if (!isMatchStatus(row.status)) {
    throw new Error(`Estado de partida inválido en base de datos: ${row.status}`);
  }
  return Match.reconstruct({
    id: row.id,
    code: row.code,
    format: row.format,
    status: row.status,
    hostUserId: row.hostUserId,
    players: [...row.players]
      .sort((a, b) => a.seat - b.seat)
      .map((p) => ({
        id: p.id,
        userId: p.userId,
        deckId: p.deckId,
        seat: p.seat,
        state: p.state as unknown as MatchPlayerState,
        joinedAt: p.joinedAt,
      })),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export class PrismaMatchRepository implements MatchRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Match | null> {
    const row = await this.prisma.match.findUnique({ where: { id }, include: { players: true } });
    return row ? toDomain(row) : null;
  }

  async findByCode(code: string): Promise<Match | null> {
    const row = await this.prisma.match.findUnique({ where: { code }, include: { players: true } });
    return row ? toDomain(row) : null;
  }

  async save(match: Match): Promise<Match> {
    const props = match.toProps();

    if (!props.id) {
      const row = await this.prisma.match.create({
        data: {
          code: props.code,
          format: props.format,
          status: props.status,
          hostUserId: props.hostUserId,
          players: {
            create: props.players.map((p) => ({
              userId: p.userId,
              deckId: p.deckId,
              seat: p.seat,
              state: p.state as unknown as Prisma.InputJsonValue,
            })),
          },
        },
        include: { players: true },
      });
      return toDomain(row);
    }

    const matchId = props.id;
    const row = await this.prisma.$transaction(async (tx) => {
      // Los jugadores solo se añaden (nunca se quitan/reemplazan), así que basta con
      // crear los nuevos (sin `id` todavía) y actualizar el estado de los existentes.
      await Promise.all([
        tx.match.update({ where: { id: matchId }, data: { status: props.status } }),
        ...props.players.map((player) => {
          const state = player.state as unknown as Prisma.InputJsonValue;
          return player.id
            ? tx.matchPlayer.update({ where: { id: player.id }, data: { state } })
            : tx.matchPlayer.create({
                data: { matchId, userId: player.userId, deckId: player.deckId, seat: player.seat, state },
              });
        }),
      ]);
      return tx.match.findUniqueOrThrow({ where: { id: matchId }, include: { players: true } });
    });

    return toDomain(row);
  }
}
