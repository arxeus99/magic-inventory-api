import { Card, CardImages, TokenPartRef } from "../../../domain/catalog/Card";
import { LEGALITY_STATUSES, Legalities, LegalityStatus } from "../../../domain/catalog/Legality";
import { isRarity } from "../../../domain/catalog/Rarity";
import { Money } from "../../../domain/pricing/Money";
import { PriceSnapshot } from "../../../domain/pricing/PriceSnapshot";
import { ExternalServiceError } from "../../../shared/errors/AppError";
import { ScryfallCard, ScryfallLegalities } from "./ScryfallTypes";

function isLegalityStatus(value: string): value is LegalityStatus {
  return (LEGALITY_STATUSES as readonly string[]).includes(value);
}

function resolveLegalities(raw: ScryfallLegalities): Legalities {
  const legalities: Legalities = {};
  for (const [format, status] of Object.entries(raw)) {
    legalities[format] = isLegalityStatus(status) ? status : "not_legal";
  }
  return legalities;
}

function resolveImages(raw: ScryfallCard): CardImages {
  const uris = raw.image_uris ?? raw.card_faces?.[0]?.image_uris;
  return {
    small: uris?.small,
    normal: uris?.normal,
    artCrop: uris?.art_crop,
  };
}

function resolveOracleText(raw: ScryfallCard): string | null {
  if (raw.oracle_text) return raw.oracle_text;
  if (raw.card_faces?.length) {
    return raw.card_faces.map((f) => `${f.name ?? ""}: ${f.oracle_text ?? ""}`).join("\n//\n");
  }
  return null;
}

// Algunos layouts especiales de Scryfall ("reversible_card" en ciertos Secret Lair
// Drops, principalmente) no traen oracle_id/type_line/color_identity a nivel del
// objeto principal — solo por cara en card_faces. Estos fallbacks cubren esos casos.
function resolveOracleId(raw: ScryfallCard): string {
  return raw.oracle_id ?? raw.card_faces?.[0]?.oracle_id ?? raw.id;
}

function resolveTypeLine(raw: ScryfallCard): string {
  return raw.type_line ?? raw.card_faces?.[0]?.type_line ?? "";
}

function resolveColorIdentity(raw: ScryfallCard): string[] {
  return raw.color_identity ?? raw.colors ?? raw.card_faces?.[0]?.colors ?? [];
}

function resolveTokenParts(raw: ScryfallCard): TokenPartRef[] {
  return (raw.all_parts ?? [])
    .filter((part) => part.component === "token")
    .map((part) => ({ id: part.id, name: part.name, typeLine: part.type_line }));
}

export const ScryfallMapper = {
  toDomainCard(raw: ScryfallCard): Card {
    if (!isRarity(raw.rarity)) {
      throw new ExternalServiceError(`Rareza desconocida devuelta por Scryfall: ${raw.rarity}`);
    }

    return Card.create({
      id: raw.id,
      oracleId: resolveOracleId(raw),
      name: raw.name,
      setCode: raw.set,
      setName: raw.set_name,
      collectorNumber: raw.collector_number,
      rarity: raw.rarity,
      colors: raw.colors ?? raw.card_faces?.[0]?.colors ?? [],
      colorIdentity: resolveColorIdentity(raw),
      manaCost: raw.mana_cost ?? null,
      cmc: raw.cmc,
      typeLine: resolveTypeLine(raw),
      oracleText: resolveOracleText(raw),
      images: resolveImages(raw),
      lang: raw.lang,
      releasedAt: raw.released_at ? new Date(raw.released_at) : null,
      legalities: resolveLegalities(raw.legalities),
      tokenParts: resolveTokenParts(raw),
      lastSyncedAt: new Date(),
    });
  },

  toPriceSnapshot(raw: ScryfallCard, date: Date): PriceSnapshot {
    return PriceSnapshot.create({
      cardId: raw.id,
      date,
      usd: Money.fromDecimal(raw.prices.usd ? Number(raw.prices.usd) : null, "USD"),
      usdFoil: Money.fromDecimal(raw.prices.usd_foil ? Number(raw.prices.usd_foil) : null, "USD"),
      eur: Money.fromDecimal(raw.prices.eur ? Number(raw.prices.eur) : null, "EUR"),
      eurFoil: Money.fromDecimal(raw.prices.eur_foil ? Number(raw.prices.eur_foil) : null, "EUR"),
      tix: Money.fromDecimal(raw.prices.tix ? Number(raw.prices.tix) : null, "TIX"),
    });
  },
};
