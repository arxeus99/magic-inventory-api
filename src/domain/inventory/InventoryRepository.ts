import { InventoryItem } from "./InventoryItem";

export type InventorySortField = "name" | "color" | "rarity" | "setCode" | "createdAt";
export type SortDirection = "asc" | "desc";

export interface InventoryListFilter {
  userId: string;
  name?: string;
  colors?: string[];
  rarity?: string;
  setCode?: string;
  sortBy?: InventorySortField;
  sortDir?: SortDirection;
  limit?: number;
  offset?: number;
}

export interface InventorySetSummary {
  setCode: string;
  setName: string;
}

export interface InventoryRepository {
  /** No filtra por userId — quien llame debe comprobar item.userId si hace falta aislar. */
  findById(id: string): Promise<InventoryItem | null>;
  /** Busca un ítem existente para la misma carta/foil/condición/idioma, para poder apilar cantidades. */
  findMatching(
    userId: string,
    cardId: string,
    foil: boolean,
    condition: string,
    language: string,
  ): Promise<InventoryItem | null>;
  list(filter: InventoryListFilter): Promise<InventoryItem[]>;
  /** Total de ítems que cumplen el filtro, ignorando limit/offset — para paginación. */
  count(filter: InventoryListFilter): Promise<number>;
  /** Expansiones distintas presentes en el inventario de ese usuario, para alimentar un selector. */
  listDistinctSets(userId: string): Promise<InventorySetSummary[]>;
  /** Suma de cantidades poseídas por ese usuario para todas las impresiones que comparten un oracleId. */
  sumQuantityByOracleId(userId: string, oracleId: string): Promise<number>;
  save(item: InventoryItem): Promise<InventoryItem>;
  delete(id: string): Promise<void>;
}
