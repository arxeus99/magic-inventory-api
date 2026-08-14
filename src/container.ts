import { env } from "./env";
import { prisma } from "./infrastructure/persistence/prisma/client";
import { PrismaCardRepository } from "./infrastructure/persistence/prisma/PrismaCardRepository";
import { PrismaInventoryRepository } from "./infrastructure/persistence/prisma/PrismaInventoryRepository";
import { PrismaPriceSnapshotRepository } from "./infrastructure/persistence/prisma/PrismaPriceSnapshotRepository";
import { ScryfallClient } from "./infrastructure/external/scryfall/ScryfallClient";

import { CardCatalogService } from "./application/catalog/CardCatalogService";
import { IdentifyCardUseCase } from "./application/catalog/IdentifyCardUseCase";
import { SearchCardsUseCase } from "./application/catalog/SearchCardsUseCase";
import { GetCardDetailUseCase } from "./application/catalog/GetCardDetailUseCase";
import { GetPriceHistoryUseCase } from "./application/catalog/GetPriceHistoryUseCase";
import { ListCardPrintingsUseCase } from "./application/catalog/ListCardPrintingsUseCase";

import { AddInventoryItemUseCase } from "./application/inventory/AddInventoryItemUseCase";
import { ListInventoryUseCase } from "./application/inventory/ListInventoryUseCase";
import { UpdateInventoryItemUseCase } from "./application/inventory/UpdateInventoryItemUseCase";
import { RemoveInventoryItemUseCase } from "./application/inventory/RemoveInventoryItemUseCase";
import { GetInventoryValueUseCase } from "./application/inventory/GetInventoryValueUseCase";

import { SyncDailyPricesUseCase } from "./application/pricing/SyncDailyPricesUseCase";

import { CardController } from "./infrastructure/http/controllers/CardController";
import { InventoryController } from "./infrastructure/http/controllers/InventoryController";

// Composition root: wiring manual de dependencias (sin framework de DI, el proyecto es
// lo bastante chico para que esto se mantenga legible).
const cardRepository = new PrismaCardRepository(prisma);
const inventoryRepository = new PrismaInventoryRepository(prisma);
const priceSnapshotRepository = new PrismaPriceSnapshotRepository(prisma);
const scryfallClient = new ScryfallClient(env.SCRYFALL_BASE_URL);

const catalogService = new CardCatalogService(cardRepository, priceSnapshotRepository, scryfallClient);

const identifyCardUseCase = new IdentifyCardUseCase(catalogService, priceSnapshotRepository);
const searchCardsUseCase = new SearchCardsUseCase(cardRepository, priceSnapshotRepository, scryfallClient);
const getCardDetailUseCase = new GetCardDetailUseCase(catalogService, priceSnapshotRepository);
const getPriceHistoryUseCase = new GetPriceHistoryUseCase(priceSnapshotRepository);
const listCardPrintingsUseCase = new ListCardPrintingsUseCase(cardRepository, priceSnapshotRepository, scryfallClient);

const addInventoryItemUseCase = new AddInventoryItemUseCase(inventoryRepository, catalogService);
const listInventoryUseCase = new ListInventoryUseCase(inventoryRepository, cardRepository, priceSnapshotRepository);
const updateInventoryItemUseCase = new UpdateInventoryItemUseCase(inventoryRepository, catalogService);
const removeInventoryItemUseCase = new RemoveInventoryItemUseCase(inventoryRepository);
const getInventoryValueUseCase = new GetInventoryValueUseCase(inventoryRepository, priceSnapshotRepository);

export const syncDailyPricesUseCase = new SyncDailyPricesUseCase(
  cardRepository,
  priceSnapshotRepository,
  scryfallClient,
);

export const cardController = new CardController(
  identifyCardUseCase,
  searchCardsUseCase,
  getCardDetailUseCase,
  getPriceHistoryUseCase,
  listCardPrintingsUseCase,
);

export const inventoryController = new InventoryController(
  addInventoryItemUseCase,
  listInventoryUseCase,
  updateInventoryItemUseCase,
  removeInventoryItemUseCase,
  getInventoryValueUseCase,
);
