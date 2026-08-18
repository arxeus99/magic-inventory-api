import { Deck as PrismaDeckRow, DeckCard as PrismaDeckCardRow, PrismaClient } from "@prisma/client";
import { Deck } from "../../../domain/deck/Deck";
import { isDeckFormat } from "../../../domain/deck/DeckFormat";
import { DeckRepository, DeckSummary } from "../../../domain/deck/DeckRepository";

type DeckRowWithCards = PrismaDeckRow & { cards: PrismaDeckCardRow[] };

function toDomain(row: DeckRowWithCards): Deck {
  if (!isDeckFormat(row.format)) {
    throw new Error(`Formato de mazo inválido en base de datos: ${row.format}`);
  }
  return Deck.create({
    id: row.id,
    userId: row.userId,
    name: row.name,
    format: row.format,
    commanderCardId: row.commanderCardId,
    entries: row.cards.map((c) => ({ cardId: c.cardId, quantity: c.quantity })),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export class PrismaDeckRepository implements DeckRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Deck | null> {
    const row = await this.prisma.deck.findUnique({ where: { id }, include: { cards: true } });
    return row ? toDomain(row) : null;
  }

  async list(userId: string): Promise<DeckSummary[]> {
    const rows = await this.prisma.deck.findMany({
      where: { userId },
      include: { cards: true },
      orderBy: { updatedAt: "desc" },
    });
    return rows.map((row) => {
      if (!isDeckFormat(row.format)) {
        throw new Error(`Formato de mazo inválido en base de datos: ${row.format}`);
      }
      return {
        id: row.id,
        name: row.name,
        format: row.format,
        cardCount: row.cards.reduce((sum, c) => sum + c.quantity, 0) + (row.commanderCardId ? 1 : 0),
        hasCommander: Boolean(row.commanderCardId),
      };
    });
  }

  async save(deck: Deck): Promise<Deck> {
    const props = deck.toProps();

    if (!props.id) {
      const row = await this.prisma.deck.create({
        data: {
          userId: props.userId,
          name: props.name,
          format: props.format,
          commanderCardId: props.commanderCardId,
          cards: { create: props.entries.map((e) => ({ cardId: e.cardId, quantity: e.quantity })) },
        },
        include: { cards: true },
      });
      return toDomain(row);
    }

    const deckId = props.id;
    const row = await this.prisma.$transaction(async (tx) => {
      await tx.deck.update({
        where: { id: deckId },
        data: { name: props.name, format: props.format, commanderCardId: props.commanderCardId },
      });
      // Reemplazamos todas las entradas en vez de diffear — más simple y suficientemente
      // rápido para el volumen de un mazo personal (decenas de cartas).
      await tx.deckCard.deleteMany({ where: { deckId } });
      if (props.entries.length > 0) {
        await tx.deckCard.createMany({
          data: props.entries.map((e) => ({ deckId, cardId: e.cardId, quantity: e.quantity })),
        });
      }
      return tx.deck.findUniqueOrThrow({ where: { id: deckId }, include: { cards: true } });
    });

    return toDomain(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.deck.delete({ where: { id } });
  }
}
