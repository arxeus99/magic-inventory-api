/** Value object simple para montos monetarios. Se guarda en centavos internamente para evitar errores de punto flotante. */
export class Money {
  private constructor(private readonly cents: number, public readonly currency: "USD" | "EUR" | "TIX") {}

  static fromDecimal(amount: number | null | undefined, currency: "USD" | "EUR" | "TIX"): Money | null {
    if (amount === null || amount === undefined || Number.isNaN(amount)) return null;
    return new Money(Math.round(amount * 100), currency);
  }

  static zero(currency: "USD" | "EUR" | "TIX"): Money {
    return new Money(0, currency);
  }

  get amount(): number {
    return this.cents / 100;
  }

  add(other: Money): Money {
    if (other.currency !== this.currency) {
      throw new Error(`No se pueden sumar montos en distinta moneda: ${this.currency} vs ${other.currency}`);
    }
    return new Money(this.cents + other.cents, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(Math.round(this.cents * factor), this.currency);
  }

  toJSON(): number {
    return this.amount;
  }
}
