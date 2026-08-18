import { WishlistItem } from "./WishlistItem";

export interface WishlistRepository {
  findById(id: string): Promise<WishlistItem | null>;
  findByCardId(cardId: string): Promise<WishlistItem | null>;
  list(): Promise<WishlistItem[]>;
  /** Suma de cantidades buscadas para todas las impresiones que comparten un oracleId. */
  sumQuantityByOracleId(oracleId: string): Promise<number>;
  save(item: WishlistItem): Promise<WishlistItem>;
  delete(id: string): Promise<void>;
}
