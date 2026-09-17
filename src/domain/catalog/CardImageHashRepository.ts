export interface CardImageHashEntry {
  cardId: string;
  hash: string;
}

/**
 * Puerto: índice de hashes perceptuales por carta, usado para el reconocimiento por foto.
 * Deliberadamente separado de CardRepository — no es un dato de Scryfall, es un dato
 * derivado que se calcula localmente y solo existe para las cartas que ya hemos cacheado.
 */
export interface CardImageHashRepository {
  save(cardId: string, hash: string): Promise<void>;
  /** Todas las entradas indexadas — se comparan en memoria contra el hash de la foto. */
  listAll(): Promise<CardImageHashEntry[]>;
  /** IDs de cartas cacheadas que todavía no tienen hash calculado (para el backfill). */
  listCardIdsMissingHash(limit?: number): Promise<string[]>;
}
