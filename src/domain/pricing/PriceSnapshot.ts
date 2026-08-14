import { Money } from "./Money";

export interface PriceSnapshotProps {
  id?: string;
  cardId: string;
  date: Date; // granularidad diaria
  usd: Money | null;
  usdFoil: Money | null;
  eur: Money | null;
  eurFoil: Money | null;
  tix: Money | null;
}

/** Entidad: precio observado de una carta en un día concreto. Inmutable una vez creada. */
export class PriceSnapshot {
  private constructor(private readonly props: PriceSnapshotProps) {}

  static create(props: PriceSnapshotProps): PriceSnapshot {
    return new PriceSnapshot(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get cardId(): string {
    return this.props.cardId;
  }

  get date(): Date {
    return this.props.date;
  }

  get usd(): Money | null {
    return this.props.usd;
  }

  get usdFoil(): Money | null {
    return this.props.usdFoil;
  }

  get eur(): Money | null {
    return this.props.eur;
  }

  get eurFoil(): Money | null {
    return this.props.eurFoil;
  }

  get tix(): Money | null {
    return this.props.tix;
  }

  /** Mejor estimación de valor de mercado para una copia no-foil en USD. */
  bestUsdEstimate(): Money | null {
    return this.props.usd ?? null;
  }
}
