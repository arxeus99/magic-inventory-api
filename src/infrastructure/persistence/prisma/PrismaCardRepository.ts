import { Card as PrismaCardRow, PrismaClient } from "@prisma/client";
import { Card } from "../../../domain/catalog/Card";
import { CardRepository, CardSearchFilter } from "../../../domain/catalog/CardRepository";
import { isRarity } from "../../../domain/catalog/Rarity";

function toDomain(row: PrismaCardRow): Card {
  if (!isRarity(row.rarity)) {
    throw new Error(`Rareza inválida en base de datos para carta ${row.id}: ${row.rarity}`);
  }
  return Card.create({
    id: row.id,
    oracleId: row.oracleId,
    name: row.name,
    setCode: row.setCode,
    setName: row.setName,
    collectorNumber: row.collectorNumber,
    rarity: row.rarity,
    colors: row.colors,
    colorIdentity: row.colorIdentity,
    manaCost: row.manaCost,
    cmc: row.cmc,
    typeLine: row.typeLine,
    oracleText: row.oracleText,
    images: {
      small: row.imageSmall ?? undefined,
      normal: row.imageNormal ?? undefined,
      artCrop: row.imageArtCrop ?? undefined,
    },
    lang: row.lang,
    releasedAt: row.releasedAt,
  });
}

export class PrismaCardRepository implements CardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Card | null> {
    const row = await this.prisma.card.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByNameExact(name: string, setCode?: string): Promise<Card | null> {
    const row = await this.prisma.card.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        ...(setCode ? { setCode: setCode.toLowerCase() } : {}),
      },
      orderBy: { releasedAt: "desc" },
    });
    return row ? toDomain(row) : null;
  }

  async findCandidatesByName(namePrefix: string, limit = 10): Promise<Card[]> {
    const rows = await this.prisma.card.findMany({
      where: { name: { contains: namePrefix, mode: "insensitive" } },
      take: limit,
      orderBy: { name: "asc" },
    });
    return rows.map(toDomain);
  }

  async search(filter: CardSearchFilter): Promise<Card[]> {
    const rows = await this.prisma.card.findMany({
      where: {
        ...(filter.name ? { name: { contains: filter.name, mode: "insensitive" } } : {}),
        ...(filter.colors?.length ? { colors: { hasSome: filter.colors } } : {}),
        ...(filter.rarity ? { rarity: filter.rarity } : {}),
        ...(filter.setCode ? { setCode: filter.setCode.toLowerCase() } : {}),
      },
      take: filter.limit ?? 50,
      skip: filter.offset ?? 0,
      orderBy: { name: "asc" },
    });
    return rows.map(toDomain);
  }

  async upsert(card: Card): Promise<void> {
    const props = card.toProps();
    await this.prisma.card.upsert({
      where: { id: props.id },
      create: {
        id: props.id,
        oracleId: props.oracleId,
        name: props.name,
        setCode: props.setCode,
        setName: props.setName,
        collectorNumber: props.collectorNumber,
        rarity: props.rarity,
        colors: props.colors,
        colorIdentity: props.colorIdentity,
        manaCost: props.manaCost,
        cmc: props.cmc,
        typeLine: props.typeLine,
        oracleText: props.oracleText,
        imageSmall: props.images.small,
        imageNormal: props.images.normal,
        imageArtCrop: props.images.artCrop,
        lang: props.lang,
        releasedAt: props.releasedAt,
      },
      update: {
        name: props.name,
        setCode: props.setCode,
        setName: props.setName,
        collectorNumber: props.collectorNumber,
        rarity: props.rarity,
        colors: props.colors,
        colorIdentity: props.colorIdentity,
        manaCost: props.manaCost,
        cmc: props.cmc,
        typeLine: props.typeLine,
        oracleText: props.oracleText,
        imageSmall: props.images.small,
        imageNormal: props.images.normal,
        imageArtCrop: props.images.artCrop,
        lang: props.lang,
        releasedAt: props.releasedAt,
      },
    });
  }

  async listAllIds(): Promise<string[]> {
    const rows = await this.prisma.card.findMany({ select: { id: true } });
    return rows.map((r) => r.id);
  }
}
