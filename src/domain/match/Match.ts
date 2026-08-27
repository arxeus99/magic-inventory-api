import { DeckFormat } from "../deck/DeckFormat";
import { applyMatchAction, MatchAction } from "./MatchAction";
import { MatchPlayerState } from "./MatchPlayerState";

export type MatchStatus = "waiting" | "active" | "finished";
export type MatchFormat = DeckFormat;

export interface MatchPlayerProps {
  id?: string;
  userId: string;
  deckId: string;
  seat: number;
  state: MatchPlayerState;
  joinedAt?: Date;
}

export interface MatchProps {
  id?: string;
  code: string;
  format: DeckFormat;
  status: MatchStatus;
  hostUserId: string;
  players: MatchPlayerProps[];
  createdAt?: Date;
  updatedAt?: Date;
}

/** Máximo de jugadores por formato — un pod de Commander admite hasta 4, un duelo Standard son 2. */
const MAX_PLAYERS: Record<DeckFormat, number> = {
  standard: 2,
  commander: 4,
};

export function maxPlayersFor(format: DeckFormat): number {
  return MAX_PLAYERS[format];
}

/**
 * Agregado raíz: una partida y sus jugadores. El servidor es la autoridad — cada
 * jugador solo puede mutar su propia `MatchPlayerState` (vía applyPlayerAction), nunca
 * la de otro. Las comprobaciones de autorización "de cara al usuario" (partida no
 * encontrada, jugador no admitido, etc.) viven en los casos de uso de application/match
 * como AppError; aquí solo quedan invariantes defensivas del propio agregado.
 */
export class Match {
  private constructor(private props: MatchProps) {}

  static create(props: {
    code: string;
    format: DeckFormat;
    hostUserId: string;
    hostDeckId: string;
    hostInitialState: MatchPlayerState;
  }): Match {
    return new Match({
      code: props.code,
      format: props.format,
      status: "waiting",
      hostUserId: props.hostUserId,
      players: [{ userId: props.hostUserId, deckId: props.hostDeckId, seat: 0, state: props.hostInitialState }],
    });
  }

  static reconstruct(props: MatchProps): Match {
    return new Match(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get code(): string {
    return this.props.code;
  }

  get format(): DeckFormat {
    return this.props.format;
  }

  get status(): MatchStatus {
    return this.props.status;
  }

  get hostUserId(): string {
    return this.props.hostUserId;
  }

  get players(): MatchPlayerProps[] {
    return this.props.players.map((p) => ({ ...p }));
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  findPlayer(userId: string): MatchPlayerProps | undefined {
    return this.props.players.find((p) => p.userId === userId);
  }

  isFull(): boolean {
    return this.props.players.length >= maxPlayersFor(this.props.format);
  }

  addPlayer(userId: string, deckId: string, initialState: MatchPlayerState): void {
    if (this.props.status !== "waiting") {
      throw new Error("La partida ya ha empezado; no se puede unir");
    }
    if (this.findPlayer(userId)) {
      throw new Error("Ese jugador ya está en la partida");
    }
    if (this.isFull()) {
      throw new Error(`La partida ya tiene el máximo de ${maxPlayersFor(this.props.format)} jugadores`);
    }
    this.props.players.push({ userId, deckId, seat: this.props.players.length, state: initialState });
  }

  start(): void {
    if (this.props.status !== "waiting") {
      throw new Error("La partida ya ha empezado");
    }
    if (this.props.players.length < 2) {
      throw new Error("Hacen falta al menos 2 jugadores para empezar");
    }
    this.props.status = "active";
  }

  applyPlayerAction(userId: string, action: MatchAction): void {
    if (this.props.status !== "active") {
      throw new Error("La partida todavía no ha empezado");
    }
    const player = this.props.players.find((p) => p.userId === userId);
    if (!player) {
      throw new Error("Ese jugador no participa en esta partida");
    }
    player.state = applyMatchAction(player.state, action);
  }

  toProps(): MatchProps {
    return { ...this.props, players: this.players };
  }
}
