import { PriceSnapshot } from "./PriceSnapshot";

export interface PriceSnapshotRepository {
  /** Upsert por (cardId, date) — si ya existe un snapshot para ese día, lo reemplaza. */
  save(snapshot: PriceSnapshot): Promise<void>;
  saveMany(snapshots: PriceSnapshot[]): Promise<void>;
  findLatestByCardId(cardId: string): Promise<PriceSnapshot | null>;
  findLatestByCardIds(cardIds: string[]): Promise<Map<string, PriceSnapshot>>;
  findHistory(cardId: string, fromDate: Date, toDate: Date): Promise<PriceSnapshot[]>;
}
