import { randomUUID } from "node:crypto";
import { MatchCardInstance, MatchPlayerState, ZoneName } from "./MatchPlayerState";

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Posición de respaldo cuando una carta entra al campo sin coordenadas explícitas: en cascada para no apilarlas todas en el mismo punto. */
function cascadePosition(battlefieldSize: number): { x: number; y: number } {
  const p = 4 + ((battlefieldSize * 9) % 70);
  return { x: p, y: p };
}

export type MatchAction =
  | { type: "draw"; count?: number }
  | { type: "mulligan" }
  | { type: "move"; instanceId: string; from: ZoneName; to: ZoneName; toTop?: boolean; position?: { x: number; y: number } }
  | { type: "toggleTap"; instanceId: string }
  | { type: "untapAll" }
  | { type: "shuffleLibrary" }
  | { type: "lifeDelta"; amount: number }
  | { type: "nextTurn" }
  | { type: "adjustCounter"; instanceId: string; kind: "plusOne" | "generic"; delta: number }
  | { type: "reposition"; instanceId: string; x: number; y: number }
  | { type: "resolveLookAtTop"; peekedIds: string[]; decisions: Record<string, "top" | "bottom" | "graveyard"> }
  | { type: "createToken"; cardId: string };

/**
 * Reducer puro sobre el estado de UN jugador. Puerto directo de `playtestReducer` del
 * frontend (magic-inventory-web/src/lib/playtest.ts): mismas reglas, misma forma de
 * estado, solo que aquí corre en el servidor (que es la autoridad) en vez del navegador.
 * A diferencia del frontend no incluye "playWithMana"/"reset": la comprobación de maná
 * ya está desactivada también en el cliente, y una partida multijugador no se
 * "reinicia" como el playtest en solitario. "createToken" solo necesita el `cardId`
 * (ya cacheado en el catálogo por GetDeckTokensUseCase antes de que el cliente pueda
 * ofrecerlo), así que sí cabe aquí como acción pura.
 */
export function applyMatchAction(state: MatchPlayerState, action: MatchAction): MatchPlayerState {
  switch (action.type) {
    case "draw": {
      const count = action.count ?? 1;
      const library = [...state.zones.library];
      const drawn = library.splice(0, count);
      return { ...state, zones: { ...state.zones, library, hand: [...state.zones.hand, ...drawn] } };
    }
    case "mulligan": {
      const library = shuffle([...state.zones.library, ...state.zones.hand]);
      const hand = library.splice(0, Math.min(7, library.length));
      return { ...state, zones: { ...state.zones, library, hand }, mulligans: state.mulligans + 1 };
    }
    case "move": {
      const source = state.zones[action.from];
      const idx = source.findIndex((c) => c.instanceId === action.instanceId);
      if (idx === -1) return state;
      const card = source[idx];
      const newSource = [...source.slice(0, idx), ...source.slice(idx + 1)];
      const dest = [...state.zones[action.to]];
      const enteringBattlefield = action.to === "battlefield";
      const battlefieldPosition = enteringBattlefield
        ? (action.position ?? cascadePosition(state.zones.battlefield.length))
        : undefined;
      const movedCard: MatchCardInstance = {
        ...card,
        tapped:
          action.to === "battlefield" || action.to === "hand" || action.to === "command" ? false : card.tapped,
        plusOneCounters: action.from === "battlefield" ? 0 : card.plusOneCounters,
        genericCounters: action.from === "battlefield" ? 0 : card.genericCounters,
        x: battlefieldPosition?.x,
        y: battlefieldPosition?.y,
      };
      if (action.to === "library" && action.toTop) {
        dest.unshift(movedCard);
      } else {
        dest.push(movedCard);
      }
      const castingCommander = action.from === "command" && enteringBattlefield && action.instanceId === state.commanderInstanceId;
      return {
        ...state,
        zones: { ...state.zones, [action.from]: newSource, [action.to]: dest },
        commanderCastCount: castingCommander ? state.commanderCastCount + 1 : state.commanderCastCount,
      };
    }
    case "toggleTap": {
      const battlefield = state.zones.battlefield.map((c) =>
        c.instanceId === action.instanceId ? { ...c, tapped: !c.tapped } : c,
      );
      return { ...state, zones: { ...state.zones, battlefield } };
    }
    case "untapAll": {
      const battlefield = state.zones.battlefield.map((c) => ({ ...c, tapped: false }));
      return { ...state, zones: { ...state.zones, battlefield } };
    }
    case "shuffleLibrary":
      return { ...state, zones: { ...state.zones, library: shuffle(state.zones.library) } };
    case "lifeDelta":
      return { ...state, life: state.life + action.amount };
    case "nextTurn": {
      const library = [...state.zones.library];
      const drawn = library.splice(0, 1);
      return {
        ...state,
        zones: {
          ...state.zones,
          library,
          hand: [...state.zones.hand, ...drawn],
          battlefield: state.zones.battlefield.map((c) => ({ ...c, tapped: false })),
        },
      };
    }
    case "adjustCounter": {
      const key = action.kind === "plusOne" ? "plusOneCounters" : "genericCounters";
      const battlefield = state.zones.battlefield.map((c) =>
        c.instanceId === action.instanceId ? { ...c, [key]: Math.max(0, c[key] + action.delta) } : c,
      );
      return { ...state, zones: { ...state.zones, battlefield } };
    }
    case "reposition": {
      const battlefield = state.zones.battlefield.map((c) =>
        c.instanceId === action.instanceId ? { ...c, x: action.x, y: action.y } : c,
      );
      return { ...state, zones: { ...state.zones, battlefield } };
    }
    case "resolveLookAtTop": {
      const peekedSet = new Set(action.peekedIds);
      const peekedInOrder = action.peekedIds
        .map((id) => state.zones.library.find((c) => c.instanceId === id))
        .filter((c): c is MatchCardInstance => c !== undefined);
      const rest = state.zones.library.filter((c) => !peekedSet.has(c.instanceId));
      const keepOnTop = peekedInOrder.filter((c) => (action.decisions[c.instanceId] ?? "top") === "top");
      const toBottom = peekedInOrder.filter((c) => action.decisions[c.instanceId] === "bottom");
      const toGraveyard = peekedInOrder.filter((c) => action.decisions[c.instanceId] === "graveyard");
      return {
        ...state,
        zones: {
          ...state.zones,
          library: [...keepOnTop, ...rest, ...toBottom],
          graveyard: [...state.zones.graveyard, ...toGraveyard],
        },
      };
    }
    case "createToken": {
      const position = cascadePosition(state.zones.battlefield.length);
      const token: MatchCardInstance = {
        instanceId: randomUUID(),
        cardId: action.cardId,
        tapped: false,
        plusOneCounters: 0,
        genericCounters: 0,
        x: position.x,
        y: position.y,
      };
      return { ...state, zones: { ...state.zones, battlefield: [...state.zones.battlefield, token] } };
    }
    default:
      return state;
  }
}
