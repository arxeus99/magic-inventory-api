import { Card } from "../../domain/catalog/Card";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { NotFoundError } from "../../shared/errors/AppError";
import { CardCatalogService } from "./CardCatalogService";

export interface CardDetail {
  card: Card;
  latestPrice: PriceSnapshot | null;
}

export class GetCardDetailUseCase {
  constructor(
    private readonly catalogService: CardCatalogService,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
  ) {}

  async execute(cardId: string): Promise<CardDetail> {
    const card = await this.catalogService.getOrFetchById(cardId);
    if (!card) {
      throw new NotFoundError(`No se encontró la carta ${cardId}`);
    }
    const latestPrice = await this.priceSnapshotRepository.findLatestByCardId(cardId);
    return { card, latestPrice };
  }
}
