import { Card } from "../../domain/catalog/Card";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { ValidationError } from "../../shared/errors/AppError";
import { rankBySimilarity } from "../../shared/utils/fuzzyMatch";
import { CardCatalogService } from "./CardCatalogService";

export interface IdentifyCardInput {
  /** Texto crudo detectado por OCR en el dispositivo (nombre de la carta, con posible ruido). */
  ocrText: string;
  /** Código de expansión, si el símbolo se pudo leer (mejora la precisión del match). */
  setCodeHint?: string;
  maxCandidates?: number;
}

export interface IdentifyCandidate {
  card: Card;
  latestPrice: PriceSnapshot | null;
  confidence: number;
}

export interface IdentifyCardOutput {
  candidates: IdentifyCandidate[];
}

/**
 * Caso de uso: a partir de texto OCR ruidoso, encontrar la(s) carta(s) más probables.
 * Estrategia: pedirle a Scryfall autocompletado sobre el texto (ya hace fuzzy matching
 * de calidad), traer la carta completa para cada nombre candidato, cachearla localmente,
 * y devolver la lista rankeada por similitud contra el texto original.
 */
export class IdentifyCardUseCase {
  constructor(
    private readonly catalogService: CardCatalogService,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
  ) {}

  async execute(input: IdentifyCardInput): Promise<IdentifyCardOutput> {
    const ocrText = input.ocrText.trim();
    if (!ocrText) {
      throw new ValidationError("ocrText no puede estar vacío");
    }
    const maxCandidates = input.maxCandidates ?? 5;

    const candidateNames = await this.catalogService.autocompleteNames(ocrText);
    // Si autocomplete no devuelve nada (texto muy ruidoso), probamos con el texto tal cual.
    const namesToTry = candidateNames.length > 0 ? candidateNames.slice(0, maxCandidates) : [ocrText];

    const fetched: Card[] = [];
    for (const name of namesToTry) {
      const card = await this.catalogService.fetchAndCacheByFuzzyName(name, input.setCodeHint);
      if (card) fetched.push(card);
    }

    // Deduplicar por oracleId (misma carta, distinta edición) quedándonos con la 1a impresión encontrada.
    const seenOracleIds = new Set<string>();
    const deduped = fetched.filter((c) => {
      if (seenOracleIds.has(c.oracleId)) return false;
      seenOracleIds.add(c.oracleId);
      return true;
    });

    const ranked = rankBySimilarity(ocrText, deduped, (c) => c.name);
    const prices = await this.priceSnapshotRepository.findLatestByCardIds(ranked.map((r) => r.item.id));

    return {
      candidates: ranked.map((r) => ({
        card: r.item,
        latestPrice: prices.get(r.item.id) ?? null,
        confidence: r.score,
      })),
    };
  }
}
