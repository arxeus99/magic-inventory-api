import { Card } from "../../domain/catalog/Card";
import { InventoryItem } from "../../domain/inventory/InventoryItem";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { InventoryItemView } from "../../application/inventory/ListInventoryUseCase";

export function serializeCard(card: Card) {
  return {
    id: card.id,
    oracleId: card.oracleId,
    name: card.name,
    setCode: card.setCode,
    setName: card.setName,
    collectorNumber: card.collectorNumber,
    rarity: card.rarity,
    colors: card.colors,
    colorIdentity: card.colorIdentity,
    manaCost: card.manaCost,
    cmc: card.cmc,
    typeLine: card.typeLine,
    oracleText: card.oracleText,
    images: card.images,
    lang: card.lang,
    releasedAt: card.releasedAt,
  };
}

export function serializePriceSnapshot(snapshot: PriceSnapshot | null) {
  if (!snapshot) return null;
  return {
    date: snapshot.date,
    usd: snapshot.usd?.amount ?? null,
    usdFoil: snapshot.usdFoil?.amount ?? null,
    eur: snapshot.eur?.amount ?? null,
    eurFoil: snapshot.eurFoil?.amount ?? null,
    tix: snapshot.tix?.amount ?? null,
  };
}

export function serializeInventoryItem(item: InventoryItem) {
  return {
    id: item.id,
    cardId: item.cardId,
    quantity: item.quantity,
    foil: item.foil,
    condition: item.condition,
    language: item.language,
    notes: item.notes,
    acquiredAt: item.acquiredAt,
    acquiredPriceUsd: item.acquiredPriceUsd?.amount ?? null,
  };
}

export function serializeInventoryItemView(view: InventoryItemView) {
  return {
    ...serializeInventoryItem(view.item),
    card: view.card ? serializeCard(view.card) : null,
    latestPrice: serializePriceSnapshot(view.latestPrice),
  };
}
