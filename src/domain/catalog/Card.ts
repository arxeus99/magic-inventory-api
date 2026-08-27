import { Legalities } from "./Legality";
import { Rarity } from "./Rarity";

export interface CardImages {
  small?: string;
  normal?: string;
  artCrop?: string;
}

/** Referencia a una carta ficha (token) que esta carta puede crear — no la carta completa. */
export interface TokenPartRef {
  id: string;
  name: string;
  typeLine: string;
}

export interface CardProps {
  id: string; // Scryfall printing UUID
  oracleId: string; // Agrupa reimpresiones de la misma carta
  name: string;
  setCode: string;
  setName: string;
  collectorNumber: string;
  rarity: Rarity;
  colors: string[];
  colorIdentity: string[];
  manaCost: string | null;
  cmc: number;
  typeLine: string;
  oracleText: string | null;
  images: CardImages;
  lang: string;
  releasedAt: Date | null;
  legalities: Legalities;
  tokenParts: TokenPartRef[];
  /** Última vez que se sincronizó contra Scryfall — permite saber si tokenParts es fiable. */
  lastSyncedAt: Date;
}

/**
 * Entidad de dominio: una impresión (printing) concreta de una carta.
 * Es un espejo local, de solo lectura desde el punto de vista del dominio,
 * de los datos que Scryfall publica para esa carta.
 */
export class Card {
  private constructor(private readonly props: CardProps) {}

  static create(props: CardProps): Card {
    if (!props.name.trim()) {
      throw new Error("Card.name no puede estar vacío");
    }
    return new Card(props);
  }

  get id(): string {
    return this.props.id;
  }

  get oracleId(): string {
    return this.props.oracleId;
  }

  get name(): string {
    return this.props.name;
  }

  get setCode(): string {
    return this.props.setCode;
  }

  get setName(): string {
    return this.props.setName;
  }

  get collectorNumber(): string {
    return this.props.collectorNumber;
  }

  get rarity(): Rarity {
    return this.props.rarity;
  }

  get colors(): string[] {
    return [...this.props.colors];
  }

  get colorIdentity(): string[] {
    return [...this.props.colorIdentity];
  }

  get manaCost(): string | null {
    return this.props.manaCost;
  }

  get cmc(): number {
    return this.props.cmc;
  }

  get typeLine(): string {
    return this.props.typeLine;
  }

  get oracleText(): string | null {
    return this.props.oracleText;
  }

  get images(): CardImages {
    return { ...this.props.images };
  }

  get lang(): string {
    return this.props.lang;
  }

  get releasedAt(): Date | null {
    return this.props.releasedAt;
  }

  get legalities(): Legalities {
    return { ...this.props.legalities };
  }

  get tokenParts(): TokenPartRef[] {
    return this.props.tokenParts.map((t) => ({ ...t }));
  }

  get lastSyncedAt(): Date {
    return this.props.lastSyncedAt;
  }

  /** Tipo básico de tierra: sin límite de copias en construido (Plains, Wastes, etc.). */
  isBasicLand(): boolean {
    return this.props.typeLine.includes("Basic Land");
  }

  /** Regla de Commander: debe ser criatura legendaria, o decir explícitamente que puede ser comandante. */
  isEligibleCommander(): boolean {
    const isLegendaryCreature = this.props.typeLine.includes("Legendary") && this.props.typeLine.includes("Creature");
    const explicitPermission = (this.props.oracleText ?? "").toLowerCase().includes("can be your commander");
    return isLegendaryCreature || explicitPermission;
  }

  toProps(): CardProps {
    return {
      ...this.props,
      colors: this.colors,
      colorIdentity: this.colorIdentity,
      images: this.images,
      legalities: this.legalities,
      tokenParts: this.tokenParts,
    };
  }
}
