import { Deck } from "./Deck";

export interface DeckSummary {
  id: string;
  name: string;
  format: Deck["format"];
  cardCount: number;
  hasCommander: boolean;
}

export interface DeckRepository {
  findById(id: string): Promise<Deck | null>;
  list(): Promise<DeckSummary[]>;
  save(deck: Deck): Promise<Deck>;
  delete(id: string): Promise<void>;
}
