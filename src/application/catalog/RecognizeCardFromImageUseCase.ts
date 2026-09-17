import { Card } from "../../domain/catalog/Card";
import { CardImageHashRepository } from "../../domain/catalog/CardImageHashRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { ImageHasher } from "../../domain/catalog/ImageHasher";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { ValidationError } from "../../shared/errors/AppError";
import { hammingDistance } from "../../shared/utils/hammingDistance";

export interface RecognizeCardFromImageInput {
  imageBuffer: Buffer;
  maxCandidates?: number;
}

export interface RecognizeCandidate {
  card: Card;
  latestPrice: PriceSnapshot | null;
  /** 1 = coincidencia perfecta de hash, 0 = ninguna relación — derivado de la distancia de Hamming. */
  confidence: number;
}

export interface RecognizeCardFromImageOutput {
  candidates: RecognizeCandidate[];
}

// El dHash usado (SharpDHashImageHasher) produce 64 bits — es la distancia máxima posible.
const HASH_BITS = 64;

/**
 * Caso de uso: a partir de una foto de una carta física, encontrar la(s) carta(s) más
 * parecidas por hash perceptual. A diferencia de IdentifyCardUseCase (que parte de texto
 * OCR y usa el autocompletado de Scryfall), este compara directamente contra el índice
 * local de hashes — por eso solo puede reconocer cartas que ya estén cacheadas y
 * hasheadas localmente (ver BackfillImageHashesUseCase y CardCatalogService.cache).
 */
export class RecognizeCardFromImageUseCase {
  constructor(
    private readonly imageHasher: ImageHasher,
    private readonly imageHashRepository: CardImageHashRepository,
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
  ) {}

  async execute(input: RecognizeCardFromImageInput): Promise<RecognizeCardFromImageOutput> {
    if (input.imageBuffer.length === 0) {
      throw new ValidationError("La imagen está vacía");
    }
    const maxCandidates = input.maxCandidates ?? 5;

    const queryHash = await this.imageHasher.hash(input.imageBuffer);
    const entries = await this.imageHashRepository.listAll();
    if (entries.length === 0) {
      return { candidates: [] };
    }

    const scored = entries
      .map((e) => ({ cardId: e.cardId, distance: hammingDistance(queryHash, e.hash) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, maxCandidates);

    const cards = await this.cardRepository.findByIds(scored.map((s) => s.cardId));
    const cardsById = new Map(cards.map((c) => [c.id, c]));
    const prices = await this.priceSnapshotRepository.findLatestByCardIds(scored.map((s) => s.cardId));

    const candidates: RecognizeCandidate[] = [];
    for (const s of scored) {
      const card = cardsById.get(s.cardId);
      if (!card) continue;
      candidates.push({
        card,
        latestPrice: prices.get(s.cardId) ?? null,
        confidence: Math.max(0, 1 - s.distance / HASH_BITS),
      });
    }

    return { candidates };
  }
}
