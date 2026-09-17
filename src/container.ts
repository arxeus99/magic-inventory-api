import { adminEmails, env } from "./env";
import { prisma } from "./infrastructure/persistence/prisma/client";
import { PrismaCardImageHashRepository } from "./infrastructure/persistence/prisma/PrismaCardImageHashRepository";
import { PrismaCardRepository } from "./infrastructure/persistence/prisma/PrismaCardRepository";
import { PrismaDeckRepository } from "./infrastructure/persistence/prisma/PrismaDeckRepository";
import { PrismaInventoryRepository } from "./infrastructure/persistence/prisma/PrismaInventoryRepository";
import { PrismaMatchRepository } from "./infrastructure/persistence/prisma/PrismaMatchRepository";
import { PrismaPreconDeckRepository } from "./infrastructure/persistence/prisma/PrismaPreconDeckRepository";
import { PrismaPriceSnapshotRepository } from "./infrastructure/persistence/prisma/PrismaPriceSnapshotRepository";
import { PrismaUserRepository } from "./infrastructure/persistence/prisma/PrismaUserRepository";
import { PrismaWishlistRepository } from "./infrastructure/persistence/prisma/PrismaWishlistRepository";
import { SharpDHashImageHasher } from "./infrastructure/external/imaging/SharpDHashImageHasher";
import { MtgJsonClient } from "./infrastructure/external/mtgjson/MtgJsonClient";
import { ScryfallClient } from "./infrastructure/external/scryfall/ScryfallClient";
import { GoogleAuthLibraryVerifier } from "./infrastructure/security/GoogleAuthLibraryVerifier";
import { JwtTokenService } from "./infrastructure/security/JwtTokenService";

import { DeckValidationService } from "./domain/deck/DeckValidationService";

import { DeleteUserUseCase } from "./application/auth/DeleteUserUseCase";
import { ListUsersUseCase } from "./application/auth/ListUsersUseCase";
import { LoginWithGoogleUseCase } from "./application/auth/LoginWithGoogleUseCase";

import { CardCatalogService } from "./application/catalog/CardCatalogService";
import { GetCardDetailUseCase } from "./application/catalog/GetCardDetailUseCase";
import { GetCardOwnershipUseCase } from "./application/catalog/GetCardOwnershipUseCase";
import { GetPriceHistoryUseCase } from "./application/catalog/GetPriceHistoryUseCase";
import { BackfillImageHashesUseCase } from "./application/catalog/BackfillImageHashesUseCase";
import { IdentifyCardUseCase } from "./application/catalog/IdentifyCardUseCase";
import { ListCardPrintingsUseCase } from "./application/catalog/ListCardPrintingsUseCase";
import { RecognizeCardFromImageUseCase } from "./application/catalog/RecognizeCardFromImageUseCase";
import { SearchCardsUseCase } from "./application/catalog/SearchCardsUseCase";

import { AddInventoryItemUseCase } from "./application/inventory/AddInventoryItemUseCase";
import { GetInventoryValueUseCase } from "./application/inventory/GetInventoryValueUseCase";
import { ListInventoryUseCase } from "./application/inventory/ListInventoryUseCase";
import { ListInventorySetsUseCase } from "./application/inventory/ListInventorySetsUseCase";
import { RemoveInventoryItemUseCase } from "./application/inventory/RemoveInventoryItemUseCase";
import { UpdateInventoryItemUseCase } from "./application/inventory/UpdateInventoryItemUseCase";

import { AddCardToDeckUseCase } from "./application/deck/AddCardToDeckUseCase";
import { CreateDeckUseCase } from "./application/deck/CreateDeckUseCase";
import { DeleteDeckUseCase } from "./application/deck/DeleteDeckUseCase";
import { GetDeckDetailUseCase } from "./application/deck/GetDeckDetailUseCase";
import { ListDecksUseCase } from "./application/deck/ListDecksUseCase";
import { RemoveCardFromDeckUseCase } from "./application/deck/RemoveCardFromDeckUseCase";
import { SetDeckCardQuantityUseCase } from "./application/deck/SetDeckCardQuantityUseCase";
import { UpdateDeckUseCase } from "./application/deck/UpdateDeckUseCase";

import { AddWishlistItemUseCase } from "./application/wishlist/AddWishlistItemUseCase";
import { ListWishlistUseCase } from "./application/wishlist/ListWishlistUseCase";
import { MoveWishlistItemToInventoryUseCase } from "./application/wishlist/MoveWishlistItemToInventoryUseCase";
import { RemoveWishlistItemUseCase } from "./application/wishlist/RemoveWishlistItemUseCase";
import { UpdateWishlistItemUseCase } from "./application/wishlist/UpdateWishlistItemUseCase";

import { GetPreconDeckDetailUseCase } from "./application/precon/GetPreconDeckDetailUseCase";
import { ImportPreconDeckUseCase } from "./application/precon/ImportPreconDeckUseCase";
import { PreconDeckCatalogService } from "./application/precon/PreconDeckCatalogService";
import { SearchPreconDecksUseCase } from "./application/precon/SearchPreconDecksUseCase";

import { SyncDailyPricesUseCase } from "./application/pricing/SyncDailyPricesUseCase";

import { ApplyMatchActionUseCase } from "./application/match/ApplyMatchActionUseCase";
import { PeekLibraryTopUseCase } from "./application/match/PeekLibraryTopUseCase";
import { CreateMatchUseCase } from "./application/match/CreateMatchUseCase";
import { GetMatchStateUseCase } from "./application/match/GetMatchStateUseCase";
import { JoinMatchUseCase } from "./application/match/JoinMatchUseCase";
import { StartMatchUseCase } from "./application/match/StartMatchUseCase";

import { AdminController } from "./infrastructure/http/controllers/AdminController";
import { AdminUserController } from "./infrastructure/http/controllers/AdminUserController";
import { AuthController } from "./infrastructure/http/controllers/AuthController";
import { CardController } from "./infrastructure/http/controllers/CardController";
import { AutocompleteCardsUseCase } from "./application/catalog/AutocompleteCardsUseCase";
import { DeckController } from "./infrastructure/http/controllers/DeckController";
import { GetPreconDiffUseCase } from "./application/precon/GetPreconDiffUseCase";
import { GetDeckTokensUseCase } from "./application/deck/GetDeckTokensUseCase";
import { InventoryController } from "./infrastructure/http/controllers/InventoryController";
import { MatchController } from "./infrastructure/http/controllers/MatchController";
import { MatchBroadcaster } from "./infrastructure/realtime/MatchBroadcaster";
import { PreconDeckController } from "./infrastructure/http/controllers/PreconDeckController";
import { WishlistController } from "./infrastructure/http/controllers/WishlistController";

// Composition root: wiring manual de dependencias (sin framework de DI, el proyecto es
// lo bastante chico para que esto se mantenga legible).
const cardRepository = new PrismaCardRepository(prisma);
const inventoryRepository = new PrismaInventoryRepository(prisma);
const priceSnapshotRepository = new PrismaPriceSnapshotRepository(prisma);
const deckRepository = new PrismaDeckRepository(prisma);
const matchRepository = new PrismaMatchRepository(prisma);
const wishlistRepository = new PrismaWishlistRepository(prisma);
const preconDeckRepository = new PrismaPreconDeckRepository(prisma);
export const userRepository = new PrismaUserRepository(prisma);
const scryfallClient = new ScryfallClient(env.SCRYFALL_BASE_URL);
const mtgJsonClient = new MtgJsonClient();
const cardImageHashRepository = new PrismaCardImageHashRepository(prisma);
const imageHasher = new SharpDHashImageHasher();

export const tokenService = new JwtTokenService(env.JWT_SECRET);
const googleVerifier = new GoogleAuthLibraryVerifier(env.GOOGLE_CLIENT_ID);

const deckValidationService = new DeckValidationService();

const loginWithGoogleUseCase = new LoginWithGoogleUseCase(userRepository, googleVerifier, tokenService);
const listUsersUseCase = new ListUsersUseCase(userRepository);
const deleteUserUseCase = new DeleteUserUseCase(userRepository);

const catalogService = new CardCatalogService(
  cardRepository,
  priceSnapshotRepository,
  scryfallClient,
  cardImageHashRepository,
  imageHasher,
);

const identifyCardUseCase = new IdentifyCardUseCase(catalogService, priceSnapshotRepository);
const recognizeCardFromImageUseCase = new RecognizeCardFromImageUseCase(
  imageHasher,
  cardImageHashRepository,
  cardRepository,
  priceSnapshotRepository,
);
const backfillImageHashesUseCase = new BackfillImageHashesUseCase(cardRepository, cardImageHashRepository, imageHasher);
const searchCardsUseCase = new SearchCardsUseCase(cardRepository, priceSnapshotRepository, scryfallClient);
const getCardDetailUseCase = new GetCardDetailUseCase(catalogService, priceSnapshotRepository);
const getPriceHistoryUseCase = new GetPriceHistoryUseCase(priceSnapshotRepository);
const listCardPrintingsUseCase = new ListCardPrintingsUseCase(cardRepository, priceSnapshotRepository, scryfallClient);
const getCardOwnershipUseCase = new GetCardOwnershipUseCase(inventoryRepository, wishlistRepository);

const addInventoryItemUseCase = new AddInventoryItemUseCase(inventoryRepository, catalogService);
const listInventoryUseCase = new ListInventoryUseCase(inventoryRepository, cardRepository, priceSnapshotRepository);
const updateInventoryItemUseCase = new UpdateInventoryItemUseCase(inventoryRepository, catalogService);
const removeInventoryItemUseCase = new RemoveInventoryItemUseCase(inventoryRepository);
const getInventoryValueUseCase = new GetInventoryValueUseCase(inventoryRepository, priceSnapshotRepository);
const listInventorySetsUseCase = new ListInventorySetsUseCase(inventoryRepository);

const createDeckUseCase = new CreateDeckUseCase(deckRepository, catalogService);
const listDecksUseCase = new ListDecksUseCase(deckRepository);
const getDeckDetailUseCase = new GetDeckDetailUseCase(
  deckRepository,
  cardRepository,
  priceSnapshotRepository,
  inventoryRepository,
  deckValidationService,
);
const updateDeckUseCase = new UpdateDeckUseCase(deckRepository, catalogService);
const deleteDeckUseCase = new DeleteDeckUseCase(deckRepository);
const addCardToDeckUseCase = new AddCardToDeckUseCase(deckRepository, catalogService);
const setDeckCardQuantityUseCase = new SetDeckCardQuantityUseCase(deckRepository);
const removeCardFromDeckUseCase = new RemoveCardFromDeckUseCase(deckRepository);

const addWishlistItemUseCase = new AddWishlistItemUseCase(wishlistRepository, catalogService);
const listWishlistUseCase = new ListWishlistUseCase(wishlistRepository, cardRepository, priceSnapshotRepository);
const updateWishlistItemUseCase = new UpdateWishlistItemUseCase(wishlistRepository);
const removeWishlistItemUseCase = new RemoveWishlistItemUseCase(wishlistRepository);
const moveWishlistItemToInventoryUseCase = new MoveWishlistItemToInventoryUseCase(
  wishlistRepository,
  inventoryRepository,
);

const preconDeckCatalogService = new PreconDeckCatalogService(preconDeckRepository, mtgJsonClient);
const searchPreconDecksUseCase = new SearchPreconDecksUseCase(preconDeckRepository, preconDeckCatalogService);
const getPreconDeckDetailUseCase = new GetPreconDeckDetailUseCase(preconDeckRepository, preconDeckCatalogService);
const importPreconDeckUseCase = new ImportPreconDeckUseCase(
  preconDeckRepository,
  preconDeckCatalogService,
  deckRepository,
  catalogService,
  inventoryRepository,
);
const getPreconDiffUseCase = new GetPreconDiffUseCase(
  deckRepository,
  preconDeckRepository,
  preconDeckCatalogService,
  cardRepository,
);
const getDeckTokensUseCase = new GetDeckTokensUseCase(deckRepository, cardRepository, catalogService);

const createMatchUseCase = new CreateMatchUseCase(deckRepository, matchRepository, cardRepository, userRepository);
const joinMatchUseCase = new JoinMatchUseCase(deckRepository, matchRepository, cardRepository, userRepository);
const startMatchUseCase = new StartMatchUseCase(matchRepository, cardRepository, userRepository);
export const getMatchStateUseCase = new GetMatchStateUseCase(matchRepository, cardRepository, userRepository);
export const applyMatchActionUseCase = new ApplyMatchActionUseCase(matchRepository, cardRepository, userRepository);
const peekLibraryTopUseCase = new PeekLibraryTopUseCase(matchRepository, cardRepository);
// `attach(io)` se llama en index.ts una vez levantado el servidor de sockets (necesita
// el mismo servidor HTTP que ya usa Express, que todavía no existe en este módulo).
export const matchBroadcaster = new MatchBroadcaster(matchRepository, cardRepository, userRepository);

export const syncDailyPricesUseCase = new SyncDailyPricesUseCase(
  cardRepository,
  priceSnapshotRepository,
  scryfallClient,
);

export const authController = new AuthController(loginWithGoogleUseCase, userRepository, adminEmails);

export const adminUserController = new AdminUserController(listUsersUseCase, deleteUserUseCase);

const autocompleteCardsUseCase = new AutocompleteCardsUseCase(catalogService);

export const cardController = new CardController(
  identifyCardUseCase,
  searchCardsUseCase,
  getCardDetailUseCase,
  getPriceHistoryUseCase,
  listCardPrintingsUseCase,
  getCardOwnershipUseCase,
  autocompleteCardsUseCase,
  recognizeCardFromImageUseCase,
);

export const inventoryController = new InventoryController(
  addInventoryItemUseCase,
  listInventoryUseCase,
  updateInventoryItemUseCase,
  removeInventoryItemUseCase,
  getInventoryValueUseCase,
  listInventorySetsUseCase,
);

export const deckController = new DeckController(
  createDeckUseCase,
  listDecksUseCase,
  getDeckDetailUseCase,
  updateDeckUseCase,
  deleteDeckUseCase,
  addCardToDeckUseCase,
  setDeckCardQuantityUseCase,
  removeCardFromDeckUseCase,
  getPreconDiffUseCase,
  getDeckTokensUseCase,
);

export const wishlistController = new WishlistController(
  addWishlistItemUseCase,
  listWishlistUseCase,
  updateWishlistItemUseCase,
  removeWishlistItemUseCase,
  moveWishlistItemToInventoryUseCase,
);

export const preconDeckController = new PreconDeckController(
  searchPreconDecksUseCase,
  getPreconDeckDetailUseCase,
  importPreconDeckUseCase,
);

export const matchController = new MatchController(
  createMatchUseCase,
  joinMatchUseCase,
  startMatchUseCase,
  getMatchStateUseCase,
  applyMatchActionUseCase,
  peekLibraryTopUseCase,
  matchBroadcaster,
);

export const adminController = new AdminController(syncDailyPricesUseCase, backfillImageHashesUseCase);
