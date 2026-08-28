import { User } from "../../domain/auth/User";
import { Card } from "../../domain/catalog/Card";
import { Deck } from "../../domain/deck/Deck";
import { DeckSummary } from "../../domain/deck/DeckRepository";
import { DeckCardView, DeckDetail } from "../../application/deck/GetDeckDetailUseCase";
import { InventoryItem } from "../../domain/inventory/InventoryItem";
import { PreconDeck } from "../../domain/precon/PreconDeck";
import { PriceSnapshot } from "../../domain/pricing/PriceSnapshot";
import { WishlistItem } from "../../domain/wishlist/WishlistItem";
import { InventoryItemView } from "../../application/inventory/ListInventoryUseCase";
import { WishlistItemView } from "../../application/wishlist/ListWishlistUseCase";
import { PreconDiffResult } from "../../application/precon/GetPreconDiffUseCase";
import { MatchCardInstanceView, MatchPlayerView, MatchView } from "../../application/match/MatchView";

export function serializeUser(user: User, isAdmin: boolean) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    emailVerified: user.isEmailVerified,
    isAdmin,
  };
}

export function serializeAdminUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    emailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  };
}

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
    legalities: card.legalities,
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

export function serializeWishlistItem(item: WishlistItem) {
  return {
    id: item.id,
    cardId: item.cardId,
    quantity: item.quantity,
    foil: item.foil,
    notes: item.notes,
  };
}

export function serializeWishlistItemView(view: WishlistItemView) {
  return {
    ...serializeWishlistItem(view.item),
    card: view.card ? serializeCard(view.card) : null,
    latestPrice: serializePriceSnapshot(view.latestPrice),
  };
}

export function serializeDeckSummary(summary: DeckSummary) {
  return {
    id: summary.id,
    name: summary.name,
    format: summary.format,
    cardCount: summary.cardCount,
    hasCommander: summary.hasCommander,
    commanderCard: summary.commanderCard ? serializeCard(summary.commanderCard) : null,
    coverCard: summary.coverCard ? serializeCard(summary.coverCard) : null,
  };
}

export function serializeDeck(deck: Deck) {
  return {
    id: deck.id,
    name: deck.name,
    format: deck.format,
    commanderCardId: deck.commanderCardId,
    coverCardId: deck.coverCardId,
    sourcePreconDeckId: deck.sourcePreconDeckId,
  };
}

function serializeDeckCardView(view: DeckCardView) {
  return {
    cardId: view.cardId,
    quantity: view.quantity,
    card: view.card ? serializeCard(view.card) : null,
    latestPrice: serializePriceSnapshot(view.latestPrice),
    ownedQuantity: view.ownedQuantity,
  };
}

export function serializeDeckDetail(detail: DeckDetail) {
  return {
    deck: serializeDeck(detail.deck),
    commander: detail.commander ? serializeDeckCardView(detail.commander) : null,
    coverCard: detail.coverCard ? serializeCard(detail.coverCard) : null,
    entries: detail.entries.map(serializeDeckCardView),
    validation: detail.validation,
    totalValueUsd: detail.totalValueUsd,
    totalValueEur: detail.totalValueEur,
  };
}

export function serializePreconDeckSummary(deck: PreconDeck) {
  return {
    id: deck.id,
    name: deck.name,
    setCode: deck.setCode,
    releaseDate: deck.releaseDate,
  };
}

function serializePreconDiffEntry(entry: PreconDiffResult["missing"][number]) {
  return {
    cardId: entry.cardId,
    name: entry.name,
    preconQuantity: entry.preconQuantity,
    deckQuantity: entry.deckQuantity,
    card: entry.card ? serializeCard(entry.card) : null,
  };
}

export function serializePreconDiff(result: PreconDiffResult) {
  return {
    preconDeckId: result.preconDeckId,
    preconDeckName: result.preconDeckName,
    missing: result.missing.map(serializePreconDiffEntry),
    extra: result.extra.map(serializePreconDiffEntry),
  };
}

export function serializeMatchCardInstance(instance: MatchCardInstanceView) {
  return {
    instanceId: instance.instanceId,
    card: serializeCard(instance.card),
    tapped: instance.tapped,
    plusOneCounters: instance.plusOneCounters,
    genericCounters: instance.genericCounters,
    x: instance.x ?? null,
    y: instance.y ?? null,
  };
}

function serializeMatchPlayerView(view: MatchPlayerView) {
  return {
    userId: view.userId,
    username: view.username,
    seat: view.seat,
    isSelf: view.isSelf,
    deckId: view.deckId,
    life: view.life,
    mulligans: view.mulligans,
    commanderCastCount: view.commanderCastCount,
    commanderInstanceId: view.commanderInstanceId,
    handCount: view.handCount,
    hand: view.hand ? view.hand.map(serializeMatchCardInstance) : null,
    libraryCount: view.libraryCount,
    battlefield: view.battlefield.map(serializeMatchCardInstance),
    graveyard: view.graveyard.map(serializeMatchCardInstance),
    exile: view.exile.map(serializeMatchCardInstance),
    command: view.command.map(serializeMatchCardInstance),
  };
}

export function serializeMatchView(view: MatchView) {
  return {
    id: view.id,
    code: view.code,
    format: view.format,
    status: view.status,
    hostUserId: view.hostUserId,
    players: view.players.map(serializeMatchPlayerView),
  };
}

export function serializePreconDeckDetail(deck: PreconDeck) {
  const commander = deck.commanderRef;
  return {
    id: deck.id,
    name: deck.name,
    setCode: deck.setCode,
    releaseDate: deck.releaseDate,
    commander,
    cards: deck.cards.filter((c) => !c.isCommander),
  };
}
