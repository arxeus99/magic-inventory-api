import { Prisma, Card as PrismaCardRow, PrismaClient } from "@prisma/client";
import { Card, TokenPartRef } from "../../../domain/catalog/Card";
import { CardRepository, CardSearchFilter } from "../../../domain/catalog/CardRepository";
import { Legalities } from "../../../domain/catalog/Legality";
import { isRarity } from "../../../domain/catalog/Rarity";

function toLegalities(value: Prisma.JsonValue): Legalities {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Legalities;
  }
  return {};
}

function toTokenParts(value: Prisma.JsonValue): TokenPartRef[] {
  if (Array.isArray(value)) {
    return value as unknown as TokenPartRef[];
  }
  return [];
}

export function cardRowToDomain(row: PrismaCardRow): Card {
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
    legalities: toLegalities(row.legalities),
    tokenParts: toTokenParts(row.tokenParts),
    lastSyncedAt: row.lastSyncedAt,
  });
}

export class PrismaCardRepository implements CardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Card | null> {
    const row = await this.prisma.card.findUnique({ where: { id } });
    return row ? cardRowToDomain(row) : null;
  }

  async findByIds(ids: string[]): Promise<Card[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.card.findMany({ where: { id: { in: ids } } });
    return rows.map(cardRowToDomain);
  }

  async findByNameExact(name: string, setCode?: string): Promise<Card | null> {
    const row = await this.prisma.card.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        ...(setCode ? { setCode: setCode.toLowerCase() } : {}),
      },
      orderBy: { releasedAt: "desc" },
    });
    return row ? cardRowToDomain(row) : null;
  }

  async findCandidatesByName(namePrefix: string, limit = 10): Promise<Card[]> {
    const rows = await this.prisma.card.findMany({
      where: { name: { contains: namePrefix, mode: "insensitive" } },
      take: limit,
      orderBy: { name: "asc" },
    });
    return rows.map(cardRowToDomain);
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
    return rows.map(cardRowToDomain);
  }

  async upsert(card: Card): Promise<void> {
    const props = card.toProps();
    const legalities = props.legalities as Prisma.InputJsonValue;
    const tokenParts = props.tokenParts as unknown as Prisma.InputJsonValue;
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
        legalities,
        tokenParts,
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
        legalities,
        tokenParts,
      },
    });
  }

  async listAllIds(): Promise<string[]> {
    const rows = await this.prisma.card.findMany({ select: { id: true } });
    return rows.map((r) => r.id);
  }
}
