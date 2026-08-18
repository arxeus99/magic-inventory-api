export interface WishlistItemProps {
  id?: string;
  userId: string;
  cardId: string;
  quantity: number;
  foil: boolean;
  notes: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

/** Entidad: una carta (o pila de copias) que el usuario quiere conseguir pero todavía no tiene. */
export class WishlistItem {
  private constructor(private props: WishlistItemProps) {}

  static create(props: WishlistItemProps): WishlistItem {
    if (props.quantity < 1) {
      throw new Error("La cantidad debe ser al menos 1");
    }
    return new WishlistItem(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get cardId(): string {
    return this.props.cardId;
  }

  get quantity(): number {
    return this.props.quantity;
  }

  get foil(): boolean {
    return this.props.foil;
  }

  get notes(): string | null {
    return this.props.notes;
  }

  changeQuantity(quantity: number): void {
    if (quantity < 1) {
      throw new Error("La cantidad no puede ser menor que 1; elimina el ítem si llega a 0");
    }
    this.props.quantity = quantity;
  }

  changeNotes(notes: string | null): void {
    this.props.notes = notes;
  }

  toProps(): WishlistItemProps {
    return { ...this.props };
  }
}
