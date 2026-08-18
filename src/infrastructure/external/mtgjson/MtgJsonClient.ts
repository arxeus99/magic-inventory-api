import { fetch } from "undici";
import { ExternalServiceError } from "../../../shared/errors/AppError";
import { MtgJsonDeckFile, MtgJsonDeckFileResponse, MtgJsonDeckListEntry, MtgJsonDeckListResponse } from "./MtgJsonTypes";

const COMMANDER_DECK_TYPES = new Set(["Commander Deck", "MTGO Commander Deck"]);

/**
 * Cliente HTTP fino sobre la API pública de MTGJSON (https://mtgjson.com), la única
 * fuente con listas estructuradas de los mazos preconstruidos oficiales — Scryfall no
 * modela "mazo precon" como objeto propio. Cada carta trae su scryfallId exacto, así
 * que no hace falta desambiguar ediciones al importar.
 */
export class MtgJsonClient {
  constructor(private readonly baseUrl: string = "https://mtgjson.com/api/v5") {}

  private async request<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "MagicInventoryApp/0.1 (contacto: dev@local)",
      },
    });
    if (!res.ok) {
      throw new ExternalServiceError(`MTGJSON respondió ${res.status} para ${path}`);
    }
    return (await res.json()) as T;
  }

  /** Todos los mazos preconstruidos de Commander publicados oficialmente. */
  async fetchCommanderDeckIndex(): Promise<MtgJsonDeckListEntry[]> {
    const response = await this.request<MtgJsonDeckListResponse>("/DeckList.json");
    return response.data.filter((entry) => COMMANDER_DECK_TYPES.has(entry.type));
  }

  async fetchDeckByFileName(fileName: string): Promise<MtgJsonDeckFile> {
    const response = await this.request<MtgJsonDeckFileResponse>(`/decks/${fileName}.json`);
    return response.data;
  }
}
