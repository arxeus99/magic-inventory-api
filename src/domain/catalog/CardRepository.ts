import { Card } from "./Card";

export interface CardSearchFilter {
  name?: string;
  colors?: string[];
  rarity?: string;
  setCode?: string;
  limit?: number;
  offset?: number;
}

/** Puerto de salida: cómo el dominio/aplicación accede al catálogo de cartas persistido. */
export interface CardRepository {
  findById(id: string): Promise<Card | null>;
  findByIds(ids: string[]): Promise<Card[]>;
  findByNameExact(name: string, setCode?: string): Promise<Card | null>;
  /** Candidatas por nombre para hacer fuzzy match (p.ej. contra texto OCR). */
  findCandidatesByName(namePrefix: string, limit?: number): Promise<Card[]>;
  search(filter: CardSearchFilter): Promise<Card[]>;
  upsert(card: Card): Promise<void>;
  /** Todas las ids de cartas cacheadas, usado por el job de snapshots de precio. */
  listAllIds(): Promise<string[]>;
}
