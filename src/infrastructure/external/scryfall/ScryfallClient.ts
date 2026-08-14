import { fetch } from "undici";
import { ExternalServiceError } from "../../../shared/errors/AppError";
import { ScryfallAutocomplete, ScryfallCard, ScryfallList } from "./ScryfallTypes";

/**
 * Cliente HTTP fino sobre la API pública de Scryfall (https://scryfall.com/docs/api).
 * Scryfall pide un User-Agent descriptivo y no abusar de la tasa de requests;
 * no requiere API key.
 */
export class ScryfallClient {
  constructor(private readonly baseUrl: string = "https://api.scryfall.com") {}

  private async request<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "MagicInventoryApp/0.1 (contacto: dev@local)",
      },
    });

    if (!res.ok) {
      if (res.status === 404) {
        throw new ExternalServiceError(`Scryfall: no encontrado (${path})`);
      }
      throw new ExternalServiceError(`Scryfall respondió ${res.status} para ${path}`);
    }

    return (await res.json()) as T;
  }

  /** Búsqueda difusa por nombre — tolera errores de tipeo/OCR. */
  async findByFuzzyName(name: string, setCode?: string): Promise<ScryfallCard> {
    const params = new URLSearchParams({ fuzzy: name });
    if (setCode) params.set("set", setCode);
    return this.request<ScryfallCard>(`/cards/named?${params.toString()}`);
  }

  /** Búsqueda exacta por nombre. */
  async findByExactName(name: string, setCode?: string): Promise<ScryfallCard> {
    const params = new URLSearchParams({ exact: name });
    if (setCode) params.set("set", setCode);
    return this.request<ScryfallCard>(`/cards/named?${params.toString()}`);
  }

  async findById(id: string): Promise<ScryfallCard> {
    return this.request<ScryfallCard>(`/cards/${id}`);
  }

  async findBySetAndCollectorNumber(setCode: string, collectorNumber: string): Promise<ScryfallCard> {
    return this.request<ScryfallCard>(`/cards/${setCode.toLowerCase()}/${collectorNumber}`);
  }

  /** Autocompletar nombres — útil para generar candidatos a partir de texto OCR ruidoso. */
  async autocomplete(query: string): Promise<string[]> {
    const params = new URLSearchParams({ q: query });
    const result = await this.request<ScryfallAutocomplete>(`/cards/autocomplete?${params.toString()}`);
    return result.data;
  }

  /** Búsqueda avanzada con la sintaxis de query de Scryfall (p.ej. `name:bolt set:lea`). */
  async search(query: string, page = 1): Promise<ScryfallList<ScryfallCard>> {
    const params = new URLSearchParams({ q: query, page: String(page) });
    return this.request<ScryfallList<ScryfallCard>>(`/cards/search?${params.toString()}`);
  }

  /** Todas las impresiones/ediciones conocidas de una carta por nombre exacto, más antigua primero. */
  async findAllPrintingsByName(name: string): Promise<ScryfallCard[]> {
    const params = new URLSearchParams({
      q: `!"${name}"`,
      unique: "prints",
      order: "released",
      dir: "asc",
    });
    try {
      const result = await this.request<ScryfallList<ScryfallCard>>(`/cards/search?${params.toString()}`);
      return result.data;
    } catch (err) {
      if (err instanceof ExternalServiceError && err.message.includes("no encontrado")) {
        return [];
      }
      throw err;
    }
  }
}
