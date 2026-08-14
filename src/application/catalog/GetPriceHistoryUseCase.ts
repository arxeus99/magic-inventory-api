import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";

export interface GetPriceHistoryInput {
  cardId: string;
  days?: number;
}

export class GetPriceHistoryUseCase {
  constructor(private readonly priceSnapshotRepository: PriceSnapshotRepository) {}

  async execute(input: GetPriceHistoryInput): Promise<PriceSnapshot[]> {
    const days = input.days ?? 30;
    const toDate = new Date();
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - days);
    return this.priceSnapshotRepository.findHistory(input.cardId, fromDate, toDate);
  }
}
