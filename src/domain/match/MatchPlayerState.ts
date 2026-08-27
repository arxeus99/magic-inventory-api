import { randomUUID } from "node:crypto";

export type ZoneName = "library" | "hand" | "battlefield" | "graveyard" | "exile" | "command";

export interface MatchCardInstance {
  instanceId: string;
  cardId: string;
  tapped: boolean;
  /** Contadores +1/+1, independientes de los contadores genéricos. */
  plusOneCounters: number;
  /** Contadores genéricos (de números "sin más" — lealtad, veneno, carga, lo que sea). */
  genericCounters: number;
  /** Posición libre en el campo de batalla, en % del contenedor. Solo tiene sentido ahí. */
  x?: number;
  y?: number;
}

/**
 * Estado de un jugador dentro de una partida: sus zonas, vida, comandante. Es el mismo
 * concepto que `PlaytestState` del frontend (src/lib/playtest.ts en magic-inventory-web),
 * salvo que aquí las cartas se referencian por `cardId` (no se guarda el CardDTO completo:
 * eso se hidrata al leer el estado, ver GetMatchStateUseCase) y no hay campo `turn` propio
 * — en fase 1 no se aplican reglas de turno compartidas entre jugadores.
 */
export interface MatchPlayerState {
  zones: Record<ZoneName, MatchCardInstance[]>;
  life: number;
  mulligans: number;
  commanderInstanceId: string | null;
  commanderCastCount: number;
}

export interface PlayerDeckInput {
  entries: { cardId: string; quantity: number }[];
  commanderCardId: string | null;
  startingLife: number;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function newInstance(cardId: string): MatchCardInstance {
  return { instanceId: randomUUID(), cardId, tapped: false, plusOneCounters: 0, genericCounters: 0 };
}

function buildLibrary(entries: PlayerDeckInput["entries"]): MatchCardInstance[] {
  const cards: MatchCardInstance[] = [];
  for (const entry of entries) {
    for (let i = 0; i < entry.quantity; i++) {
      cards.push(newInstance(entry.cardId));
    }
  }
  return shuffle(cards);
}

export function buildInitialPlayerState(input: PlayerDeckInput): MatchPlayerState {
  const library = buildLibrary(input.entries);
  const hand = library.splice(0, Math.min(7, library.length));
  const commanderInstance = input.commanderCardId ? newInstance(input.commanderCardId) : null;
  const command: MatchCardInstance[] = commanderInstance ? [commanderInstance] : [];
  return {
    zones: { library, hand, battlefield: [], graveyard: [], exile: [], command },
    life: input.startingLife,
    mulligans: 0,
    commanderInstanceId: commanderInstance?.instanceId ?? null,
    commanderCastCount: 0,
  };
}
