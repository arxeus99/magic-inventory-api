import { InventoryItem } from "./InventoryItem";

export type InventorySortField = "name" | "color" | "rarity" | "setCode" | "createdAt";
export type SortDirection = "asc" | "desc";

export interface InventoryListFilter {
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
  findById(id: string): Promise<InventoryItem | null>;
  /** Busca un ítem existente para la misma carta/foil/condición/idioma, para poder apilar cantidades. */
  findMatching(cardId: string, foil: boolean, condition: string, language: string): Promise<InventoryItem | null>;
  list(filter: InventoryListFilter): Promise<InventoryItem[]>;
  /** Total de ítems que cumplen el filtro, ignorando limit/offset — para paginación. */
  count(filter: InventoryListFilter): Promise<number>;
  /** Expansiones distintas presentes en el inventario, para alimentar un selector. */
  listDistinctSets(): Promise<InventorySetSummary[]>;
  /** Suma de cantidades poseídas para todas las impresiones que comparten un oracleId (cualquier edición cuenta). */
  sumQuantityByOracleId(oracleId: string): Promise<number>;
  save(item: InventoryItem): Promise<InventoryItem>;
  delete(id: string): Promise<void>;
}
