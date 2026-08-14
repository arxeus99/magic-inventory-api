import { Card, CardImages } from "../../../domain/catalog/Card";
import { isRarity } from "../../../domain/catalog/Rarity";
import { Money } from "../../../domain/pricing/Money";
import { PriceSnapshot } from "../../../domain/pricing/PriceSnapshot";
import { ExternalServiceError } from "../../../shared/errors/AppError";
import { ScryfallCard } from "./ScryfallTypes";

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

export const ScryfallMapper = {
  toDomainCard(raw: ScryfallCard): Card {
    if (!isRarity(raw.rarity)) {
      throw new ExternalServiceError(`Rareza desconocida devuelta por Scryfall: ${raw.rarity}`);
    }

    return Card.create({
      id: raw.id,
      oracleId: raw.oracle_id,
      name: raw.name,
      setCode: raw.set,
      setName: raw.set_name,
      collectorNumber: raw.collector_number,
      rarity: raw.rarity,
      colors: raw.colors ?? [],
      colorIdentity: raw.color_identity,
      manaCost: raw.mana_cost ?? null,
      cmc: raw.cmc,
      typeLine: raw.type_line,
      oracleText: resolveOracleText(raw),
      images: resolveImages(raw),
      lang: raw.lang,
      releasedAt: raw.released_at ? new Date(raw.released_at) : null,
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
