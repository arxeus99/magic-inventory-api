/** Subconjunto de los campos de la API pública de MTGJSON (https://mtgjson.com) que nos interesan. */
export interface MtgJsonDeckListEntry {
  code: string;
  fileName: string;
  name: string;
  releaseDate: string | null;
  type: string;
}

export interface MtgJsonDeckListResponse {
  meta: { date: string; version: string };
  data: MtgJsonDeckListEntry[];
}

export interface MtgJsonCardRef {
  name: string;
  count: number;
  identifiers?: { scryfallId?: string };
}

export interface MtgJsonDeckFile {
  code: string;
  name: string;
  releaseDate: string | null;
  commander?: MtgJsonCardRef[];
  mainBoard: MtgJsonCardRef[];
}

export interface MtgJsonDeckFileResponse {
  data: MtgJsonDeckFile;
}
