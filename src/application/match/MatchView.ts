import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { UserRepository } from "../../domain/auth/UserRepository";
import { Match, MatchFormat, MatchStatus } from "../../domain/match/Match";
import { MatchCardInstance, ZoneName } from "../../domain/match/MatchPlayerState";

export interface MatchCardInstanceView {
  instanceId: string;
  card: Card;
  tapped: boolean;
  plusOneCounters: number;
  genericCounters: number;
  x?: number;
  y?: number;
}

/**
 * Vista de un jugador dentro de una partida, ya redactada para quien la pide (`isSelf`):
 * mano y contenido del mazo solo se hidratan/revelan para el propio jugador — para el
 * resto solo se exponen los recuentos (`handCount`/`libraryCount`). Las zonas públicas
 * (campo de batalla, cementerio, exilio, mando) se ven completas para todos, como en
 * una partida real. El mazo propio tampoco se revela entero (a diferencia del playtest
 * en solitario): solo se ve mediante acciones explícitas como "mirar arriba".
 */
export interface MatchPlayerView {
  userId: string;
  username: string;
  seat: number;
  isSelf: boolean;
  /** Solo se revela para isSelf — hace falta para pedir la lista de tokens del propio mazo. */
  deckId: string | null;
  life: number;
  mulligans: number;
  commanderCastCount: number;
  commanderInstanceId: string | null;
  handCount: number;
  hand: MatchCardInstanceView[] | null;
  libraryCount: number;
  battlefield: MatchCardInstanceView[];
  graveyard: MatchCardInstanceView[];
  exile: MatchCardInstanceView[];
  command: MatchCardInstanceView[];
}

export interface MatchView {
  id: string;
  code: string;
  format: MatchFormat;
  status: MatchStatus;
  hostUserId: string;
  players: MatchPlayerView[];
}

const PUBLIC_ZONES: ZoneName[] = ["battlefield", "graveyard", "exile", "command"];

export function hydrateZone(instances: MatchCardInstance[], cardsById: Map<string, Card>): MatchCardInstanceView[] {
  const hydrated: MatchCardInstanceView[] = [];
  for (const instance of instances) {
    const card = cardsById.get(instance.cardId);
    if (!card) continue; // no debería pasar (toda carta jugada viene del catálogo), pero no rompemos la vista por una carta huérfana
    hydrated.push({
      instanceId: instance.instanceId,
      card,
      tapped: instance.tapped,
      plusOneCounters: instance.plusOneCounters,
      genericCounters: instance.genericCounters,
      x: instance.x,
      y: instance.y,
    });
  }
  return hydrated;
}

function collectCardIds(match: Match, viewerUserId: string): string[] {
  const ids = new Set<string>();
  for (const player of match.players) {
    for (const zone of PUBLIC_ZONES) {
      player.state.zones[zone].forEach((i) => ids.add(i.cardId));
    }
    if (player.userId === viewerUserId) {
      player.state.zones.hand.forEach((i) => ids.add(i.cardId));
    }
  }
  return [...ids];
}

/** Todas las cartas que hay en juego en la partida entera (todas las zonas de todos los
 * jugadores, incluida cada mano) — usarlo internamente para hidratar de una sola vez no
 * es una filtración: la redacción por espectador pasa por `buildMatchView`, esto solo
 * evita pedir el catálogo repetidamente por jugador. */
function collectAllCardIds(match: Match): string[] {
  const ids = new Set<string>();
  for (const player of match.players) {
    for (const zone of Object.keys(player.state.zones) as ZoneName[]) {
      if (zone === "library") continue; // el mazo nunca se hidrata, ni siquiera internamente hace falta
      player.state.zones[zone].forEach((i) => ids.add(i.cardId));
    }
  }
  return [...ids];
}

/** Construcción pura (sin I/O) de la vista para `viewerUserId` a partir de datos ya cargados. */
export function buildMatchView(
  match: Match,
  viewerUserId: string,
  cardsById: Map<string, Card>,
  usernamesByUserId: Map<string, string>,
): MatchView {
  return {
    id: match.id as string,
    code: match.code,
    format: match.format,
    status: match.status,
    hostUserId: match.hostUserId,
    players: match.players.map((p) => {
      const isSelf = p.userId === viewerUserId;
      return {
        userId: p.userId,
        username: usernamesByUserId.get(p.userId) ?? p.userId,
        seat: p.seat,
        isSelf,
        deckId: isSelf ? p.deckId : null,
        life: p.state.life,
        mulligans: p.state.mulligans,
        commanderCastCount: p.state.commanderCastCount,
        commanderInstanceId: isSelf ? p.state.commanderInstanceId : null,
        handCount: p.state.zones.hand.length,
        hand: isSelf ? hydrateZone(p.state.zones.hand, cardsById) : null,
        libraryCount: p.state.zones.library.length,
        battlefield: hydrateZone(p.state.zones.battlefield, cardsById),
        graveyard: hydrateZone(p.state.zones.graveyard, cardsById),
        exile: hydrateZone(p.state.zones.exile, cardsById),
        command: hydrateZone(p.state.zones.command, cardsById),
      };
    }),
  };
}

/** Ensambla la vista de la partida para UN jugador (los casos de uso que responden a una sola petición). */
export async function assembleMatchView(
  match: Match,
  viewerUserId: string,
  cardRepository: CardRepository,
  userRepository: UserRepository,
): Promise<MatchView> {
  const [cards, users] = await Promise.all([
    cardRepository.findByIds(collectCardIds(match, viewerUserId)),
    userRepository.findByIds(match.players.map((p) => p.userId)),
  ]);
  const cardsById = new Map(cards.map((c) => [c.id, c]));
  const usernamesByUserId = new Map(users.map((u) => [u.id as string, u.username]));
  return buildMatchView(match, viewerUserId, cardsById, usernamesByUserId);
}

/**
 * Ensambla la vista de CADA jugador de la partida en un solo pase — usado por el
 * broadcaster tras cualquier cambio: sin esto, avisar a N jugadores conectados costaba
 * N vueltas completas a la base de datos (una partida ida y vuelta por cada uno); así
 * son solo 2 (cartas + usuarios), sin importar cuánta gente esté conectada.
 */
export async function assembleAllMatchViews(
  match: Match,
  cardRepository: CardRepository,
  userRepository: UserRepository,
): Promise<Map<string, MatchView>> {
  const [cards, users] = await Promise.all([
    cardRepository.findByIds(collectAllCardIds(match)),
    userRepository.findByIds(match.players.map((p) => p.userId)),
  ]);
  const cardsById = new Map(cards.map((c) => [c.id, c]));
  const usernamesByUserId = new Map(users.map((u) => [u.id as string, u.username]));

  const viewsByUserId = new Map<string, MatchView>();
  for (const player of match.players) {
    viewsByUserId.set(player.userId, buildMatchView(match, player.userId, cardsById, usernamesByUserId));
  }
  return viewsByUserId;
}
