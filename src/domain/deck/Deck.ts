import { DeckFormat } from "./DeckFormat";

export interface DeckEntry {
  cardId: string;
  quantity: number;
}

export interface DeckProps {
  id?: string;
  userId: string;
  name: string;
  format: DeckFormat;
  commanderCardId: string | null;
  coverCardId: string | null;
  sourcePreconDeckId: string | null;
  entries: DeckEntry[];
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Entidad: una baraja, como lista estructural de cartas (por id de impresión) y
 * cantidades. No conoce reglas de formato (tamaño mínimo, límite de copias,
 * identidad de color...) — eso vive en DeckValidationService, que sí tiene
 * acceso a los datos de las cartas referenciadas.
 */
export class Deck {
  private constructor(private props: DeckProps) {}

  static create(props: DeckProps): Deck {
    if (!props.name.trim()) {
      throw new Error("Deck.name no puede estar vacío");
    }
    if (props.commanderCardId && props.format !== "commander") {
      throw new Error("Solo los mazos de Commander pueden tener un comandante");
    }
    return new Deck(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get name(): string {
    return this.props.name;
  }

  get format(): DeckFormat {
    return this.props.format;
  }

  get commanderCardId(): string | null {
    return this.props.commanderCardId;
  }

  get coverCardId(): string | null {
    return this.props.coverCardId;
  }

  get sourcePreconDeckId(): string | null {
    return this.props.sourcePreconDeckId;
  }

  get entries(): DeckEntry[] {
    return this.props.entries.map((e) => ({ ...e }));
  }

  changeName(name: string): void {
    if (!name.trim()) {
      throw new Error("Deck.name no puede estar vacío");
    }
    this.props.name = name;
  }

  setCommander(cardId: string | null): void {
    if (cardId && this.props.format !== "commander") {
      throw new Error("Solo los mazos de Commander pueden tener un comandante");
    }
    this.props.commanderCardId = cardId;
  }

  /** Portada opcional del mazo (pensada para mazos que no son de Commander). */
  setCoverCard(cardId: string | null): void {
    this.props.coverCardId = cardId;
  }

  addCard(cardId: string, quantity: number): void {
    if (quantity < 1) {
      throw new Error("La cantidad debe ser al menos 1");
    }
    const existing = this.props.entries.find((e) => e.cardId === cardId);
    if (existing) {
      existing.quantity += quantity;
    } else {
      this.props.entries.push({ cardId, quantity });
    }
  }

  setCardQuantity(cardId: string, quantity: number): void {
    if (quantity < 1) {
      throw new Error("La cantidad debe ser al menos 1; usa removeCard para quitarla");
    }
    const existing = this.props.entries.find((e) => e.cardId === cardId);
    if (!existing) {
      throw new Error(`La carta ${cardId} no está en el mazo`);
    }
    existing.quantity = quantity;
  }

  removeCard(cardId: string): void {
    this.props.entries = this.props.entries.filter((e) => e.cardId !== cardId);
    if (this.props.commanderCardId === cardId) {
      this.props.commanderCardId = null;
    }
  }

  /** Total de cartas del mazo, sin contar el comandante (que se cuenta aparte). */
  totalCardCount(): number {
    return this.props.entries.reduce((sum, e) => sum + e.quantity, 0);
  }

  toProps(): DeckProps {
    return { ...this.props, entries: this.entries };
  }
}
