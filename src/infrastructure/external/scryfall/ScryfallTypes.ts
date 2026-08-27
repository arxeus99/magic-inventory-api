/** Subconjunto de los campos de la API de Scryfall que nos interesan. */
export interface ScryfallImageUris {
  small?: string;
  normal?: string;
  art_crop?: string;
}

export interface ScryfallCardFace {
  name?: string;
  oracle_id?: string;
  type_line?: string;
  oracle_text?: string;
  colors?: string[];
  image_uris?: ScryfallImageUris;
}

export interface ScryfallPrices {
  usd: string | null;
  usd_foil: string | null;
  eur: string | null;
  eur_foil: string | null;
  tix: string | null;
}

/** Formato -> "legal" | "not_legal" | "banned" | "restricted". Scryfall trae uno por cada formato que soporta. */
export type ScryfallLegalities = Record<string, string>;

/** Carta relacionada (token que crea, meld, etc.) — solo la referencia, no el objeto completo. */
export interface ScryfallRelatedCard {
  id: string;
  component: string; // "token" | "combo_piece" | "meld_part" | "meld_result"
  name: string;
  type_line: string;
}

export interface ScryfallCard {
  id: string;
  // Ausente en algunos layouts especiales (p.ej. "reversible_card" de ciertos Secret
  // Lair Drops), donde cada cara en card_faces tiene su propio oracle_id.
  oracle_id?: string;
  name: string;
  set: string;
  set_name: string;
  collector_number: string;
  rarity: string;
  colors?: string[];
  color_identity?: string[];
  mana_cost?: string;
  cmc: number;
  type_line?: string;
  oracle_text?: string;
  image_uris?: ScryfallImageUris;
  card_faces?: ScryfallCardFace[];
  all_parts?: ScryfallRelatedCard[];
  prices: ScryfallPrices;
  legalities: ScryfallLegalities;
  lang: string;
  released_at: string;
}

export interface ScryfallList<T> {
  object: "list";
  data: T[];
  has_more?: boolean;
  next_page?: string;
}

export interface ScryfallAutocomplete {
  object: "catalog";
  data: string[];
}

export interface ScryfallError {
  object: "error";
  status: number;
  code: string;
  details: string;
}
