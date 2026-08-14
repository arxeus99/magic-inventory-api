import { Card } from "../../domain/catalog/Card";
import { CardRepository } from "../../domain/catalog/CardRepository";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { PriceSnapshotRepository } from "../../domain/pricing/PriceSnapshotRepository";
import { ScryfallClient } from "../../infrastructure/external/scryfall/ScryfallClient";
import { ScryfallMapper } from "../../infrastructure/external/scryfall/ScryfallMapper";
import { ValidationError } from "../../shared/errors/AppError";

export interface CardPrinting {
  card: Card;
  latestPrice: PriceSnapshot | null;
}

/**
 * Trae todas las ediciones/impresiones conocidas de una carta por nombre (p.ej. las
 * ~30 versiones distintas de "Lightning Bolt"), para que el usuario pueda elegir cuál
 * tiene en la mano en vez de quedarse con la primera que encontró el identify.
 */
export class ListCardPrintingsUseCase {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly priceSnapshotRepository: PriceSnapshotRepository,
    private readonly scryfallClient: ScryfallClient,
  ) {}

  async execute(name: string): Promise<CardPrinting[]> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ValidationError("name no puede estar vacío");
    }

    const rawPrintings = await this.scryfallClient.findAllPrintingsByName(trimmed);

    const cards: Card[] = [];
    for (const raw of rawPrintings) {
      const card = ScryfallMapper.toDomainCard(raw);
      await this.cardRepository.upsert(card);
      await this.priceSnapshotRepository.save(ScryfallMapper.toPriceSnapshot(raw, new Date()));
      cards.push(card);
    }

    const prices = await this.priceSnapshotRepository.findLatestByCardIds(cards.map((c) => c.id));
    return cards.map((card) => ({ card, latestPrice: prices.get(card.id) ?? null }));
  }
}
