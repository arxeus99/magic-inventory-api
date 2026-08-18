import { CardCondition } from "./CardCondition";
import { Money } from "../pricing/Money";

export interface InventoryItemProps {
  id?: string;
  userId: string;
  cardId: string;
  quantity: number;
  foil: boolean;
  condition: CardCondition;
  language: string;
  notes: string | null;
  acquiredAt: Date | null;
  acquiredPriceUsd: Money | null;
  createdAt?: Date;
  updatedAt?: Date;
}

/** Entidad: una pila de N copias iguales (misma carta/foil/condición/idioma) en el inventario del usuario. */
export class InventoryItem {
  private constructor(private props: InventoryItemProps) {}

  static create(props: InventoryItemProps): InventoryItem {
    if (props.quantity < 1) {
      throw new Error("La cantidad de un ítem de inventario debe ser al menos 1");
    }
    return new InventoryItem(props);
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

  get condition(): CardCondition {
    return this.props.condition;
  }

  get language(): string {
    return this.props.language;
  }

  get notes(): string | null {
    return this.props.notes;
  }

  get acquiredAt(): Date | null {
    return this.props.acquiredAt;
  }

  get acquiredPriceUsd(): Money | null {
    return this.props.acquiredPriceUsd;
  }

  /** Reasigna este ítem a otra impresión/edición de una carta (p.ej. corregir la expansión). */
  changeCard(cardId: string): void {
    if (!cardId.trim()) {
      throw new Error("cardId no puede estar vacío");
    }
    this.props.cardId = cardId;
  }

  changeQuantity(newQuantity: number): void {
    if (newQuantity < 1) {
      throw new Error("La cantidad no puede ser menor que 1; elimina el ítem si llega a 0");
    }
    this.props.quantity = newQuantity;
  }

  changeCondition(condition: CardCondition): void {
    this.props.condition = condition;
  }

  changeNotes(notes: string | null): void {
    this.props.notes = notes;
  }

  /** Valor de mercado estimado de esta pila dado el precio unitario más reciente. */
  estimatedValue(unitPrice: Money): Money {
    return unitPrice.multiply(this.props.quantity);
  }

  toProps(): InventoryItemProps {
    return { ...this.props };
  }
}
