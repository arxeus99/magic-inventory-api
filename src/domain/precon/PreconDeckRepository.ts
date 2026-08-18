import { PreconDeck, PreconDeckCardRef } from "./PreconDeck";

export interface PreconDeckIndexEntry {
  mtgjsonCode: string;
  name: string;
  setCode: string;
  releaseDate: Date | null;
}

export interface PreconDeckRepository {
  isEmpty(): Promise<boolean>;
  /** Guarda solo metadata (sin cartas todavía) — usado al sincronizar el índice completo. */
  upsertIndex(entries: PreconDeckIndexEntry[]): Promise<void>;
  search(query: string, limit?: number): Promise<PreconDeck[]>;
  findById(id: string): Promise<PreconDeck | null>;
  /** Rellena las cartas de un precon ya indexado (fetch perezoso bajo demanda). */
  saveCards(id: string, cards: PreconDeckCardRef[]): Promise<PreconDeck>;
}
