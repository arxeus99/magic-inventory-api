import { WishlistItem } from "./WishlistItem";

export interface WishlistRepository {
  findById(id: string): Promise<WishlistItem | null>;
  findByCardId(userId: string, cardId: string): Promise<WishlistItem | null>;
  list(userId: string): Promise<WishlistItem[]>;
  /** Suma de cantidades buscadas por ese usuario para todas las impresiones que comparten un oracleId. */
  sumQuantityByOracleId(userId: string, oracleId: string): Promise<number>;
  save(item: WishlistItem): Promise<WishlistItem>;
  delete(id: string): Promise<void>;
}
