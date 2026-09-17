import { CardImageHashRepository } from "../../domain/catalog/CardImageHashRepository";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { ImageHasher } from "../../domain/catalog/ImageHasher";
import { fetchImageBuffer } from "../../infrastructure/external/imaging/fetchImageBuffer";

export interface BackfillImageHashesOutput {
  processed: number;
  failed: number;
  /** Si quedan más cartas sin hashear tras esta tanda (para saber si conviene repetir la llamada). */
  moreRemaining: boolean;
}

const CONCURRENCY = 4;

/**
 * Rellena el índice de hashes perceptuales para las cartas que ya tenemos cacheadas
 * localmente pero que todavía no tienen `perceptualHash` (p.ej. cartas cacheadas antes de
 * que existiera esta funcionalidad). Se pensó para ejecutarse en tandas manuales desde
 * /admin — no hace falta indexar las ~90k impresiones de Scryfall, solo las que este
 * usuario ya ha tocado (buscado, añadido a inventario/mazos), que es justo lo que hace
 * falta para reconocer sus propias cartas físicas.
 */
export class BackfillImageHashesUseCase {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly imageHashRepository: CardImageHashRepository,
    private readonly imageHasher: ImageHasher,
  ) {}

  async execute(batchSize = 200): Promise<BackfillImageHashesOutput> {
    const cardIds = await this.imageHashRepository.listCardIdsMissingHash(batchSize);
    const cards = await this.cardRepository.findByIds(cardIds);

    let processed = 0;
    let failed = 0;

    for (let i = 0; i < cards.length; i += CONCURRENCY) {
      const batch = cards.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(
        batch.map(async (card) => {
          const imageUrl = card.images.normal ?? card.images.small;
          if (!imageUrl) throw new Error(`Carta ${card.id} sin imagen`);
          const buffer = await fetchImageBuffer(imageUrl);
          const hash = await this.imageHasher.hash(buffer);
          await this.imageHashRepository.save(card.id, hash);
        }),
      );
      for (const r of results) {
        if (r.status === "fulfilled") processed++;
        else failed++;
      }
    }

    const remaining = await this.imageHashRepository.listCardIdsMissingHash(1);
    return { processed, failed, moreRemaining: remaining.length > 0 };
  }
}
