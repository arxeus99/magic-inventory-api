import { Card } from "../catalog/Card";
import { Deck } from "./Deck";

export interface DeckSummary {
  id: string;
  name: string;
  format: Deck["format"];
  cardCount: number;
  hasCommander: boolean;
  commanderCard: Card | null;
  coverCard: Card | null;
}

export interface DeckRepository {
  /** No filtra por userId — quien llame debe comprobar deck.userId si hace falta aislar. */
  findById(id: string): Promise<Deck | null>;
  list(userId: string): Promise<DeckSummary[]>;
  save(deck: Deck): Promise<Deck>;
  delete(id: string): Promise<void>;
}
