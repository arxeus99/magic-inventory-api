import { adminEmails, env } from "./env";
import { prisma } from "./infrastructure/persistence/prisma/client";
import { PrismaCardRepository } from "./infrastructure/persistence/prisma/PrismaCardRepository";
import { PrismaDeckRepository } from "./infrastructure/persistence/prisma/PrismaDeckRepository";
import { PrismaEmailVerificationCodeRepository } from "./infrastructure/persistence/prisma/PrismaEmailVerificationCodeRepository";
import { PrismaInventoryRepository } from "./infrastructure/persistence/prisma/PrismaInventoryRepository";
import { PrismaPreconDeckRepository } from "./infrastructure/persistence/prisma/PrismaPreconDeckRepository";
import { PrismaPriceSnapshotRepository } from "./infrastructure/persistence/prisma/PrismaPriceSnapshotRepository";
import { PrismaUserRepository } from "./infrastructure/persistence/prisma/PrismaUserRepository";
import { PrismaWishlistRepository } from "./infrastructure/persistence/prisma/PrismaWishlistRepository";
import { MtgJsonClient } from "./infrastructure/external/mtgjson/MtgJsonClient";
import { ResendEmailSender } from "./infrastructure/external/resend/ResendEmailSender";
import { ScryfallClient } from "./infrastructure/external/scryfall/ScryfallClient";
import { BcryptPasswordHasher } from "./infrastructure/security/BcryptPasswordHasher";
import { JwtTokenService } from "./infrastructure/security/JwtTokenService";

import { DeckValidationService } from "./domain/deck/DeckValidationService";

import { DeleteUserUseCase } from "./application/auth/DeleteUserUseCase";
import { ListUsersUseCase } from "./application/auth/ListUsersUseCase";
import { LoginUseCase } from "./application/auth/LoginUseCase";
import { RegisterUserUseCase } from "./application/auth/RegisterUserUseCase";
import { ResendVerificationCodeUseCase } from "./application/auth/ResendVerificationCodeUseCase";
import { VerificationCodeService } from "./application/auth/VerificationCodeService";
import { VerifyEmailUseCase } from "./application/auth/VerifyEmailUseCase";

import { CardCatalogService } from "./application/catalog/CardCatalogService";
import { GetCardDetailUseCase } from "./application/catalog/GetCardDetailUseCase";
import { GetCardOwnershipUseCase } from "./application/catalog/GetCardOwnershipUseCase";
import { GetPriceHistoryUseCase } from "./application/catalog/GetPriceHistoryUseCase";
import { IdentifyCardUseCase } from "./application/catalog/IdentifyCardUseCase";
import { ListCardPrintingsUseCase } from "./application/catalog/ListCardPrintingsUseCase";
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

import { AdminController } from "./infrastructure/http/controllers/AdminController";
import { AdminUserController } from "./infrastructure/http/controllers/AdminUserController";
import { AuthController } from "./infrastructure/http/controllers/AuthController";
import { CardController } from "./infrastructure/http/controllers/CardController";
import { DeckController } from "./infrastructure/http/controllers/DeckController";
import { InventoryController } from "./infrastructure/http/controllers/InventoryController";
import { PreconDeckController } from "./infrastructure/http/controllers/PreconDeckController";
import { WishlistController } from "./infrastructure/http/controllers/WishlistController";

// Composition root: wiring manual de dependencias (sin framework de DI, el proyecto es
// lo bastante chico para que esto se mantenga legible).
const cardRepository = new PrismaCardRepository(prisma);
const inventoryRepository = new PrismaInventoryRepository(prisma);
const priceSnapshotRepository = new PrismaPriceSnapshotRepository(prisma);
const deckRepository = new PrismaDeckRepository(prisma);
const wishlistRepository = new PrismaWishlistRepository(prisma);
const preconDeckRepository = new PrismaPreconDeckRepository(prisma);
export const userRepository = new PrismaUserRepository(prisma);
const emailVerificationCodeRepository = new PrismaEmailVerificationCodeRepository(prisma);
const scryfallClient = new ScryfallClient(env.SCRYFALL_BASE_URL);
const mtgJsonClient = new MtgJsonClient();

const passwordHasher = new BcryptPasswordHasher();
export const tokenService = new JwtTokenService(env.JWT_SECRET);
const emailSender = new ResendEmailSender(env.RESEND_API_KEY, env.EMAIL_FROM);
const verificationCodeService = new VerificationCodeService(emailVerificationCodeRepository, passwordHasher, emailSender);

const deckValidationService = new DeckValidationService();

const registerUserUseCase = new RegisterUserUseCase(userRepository, passwordHasher, verificationCodeService);
const verifyEmailUseCase = new VerifyEmailUseCase(
  userRepository,
  emailVerificationCodeRepository,
  passwordHasher,
  tokenService,
);
const resendVerificationCodeUseCase = new ResendVerificationCodeUseCase(
  userRepository,
  emailVerificationCodeRepository,
  verificationCodeService,
);
const loginUseCase = new LoginUseCase(userRepository, passwordHasher, tokenService);
const listUsersUseCase = new ListUsersUseCase(userRepository);
const deleteUserUseCase = new DeleteUserUseCase(userRepository);

const catalogService = new CardCatalogService(cardRepository, priceSnapshotRepository, scryfallClient);

const identifyCardUseCase = new IdentifyCardUseCase(catalogService, priceSnapshotRepository);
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

const createDeckUseCase = new CreateDeckUseCase(deckRepository);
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

export const syncDailyPricesUseCase = new SyncDailyPricesUseCase(
  cardRepository,
  priceSnapshotRepository,
  scryfallClient,
);

export const authController = new AuthController(
  registerUserUseCase,
  verifyEmailUseCase,
  resendVerificationCodeUseCase,
  loginUseCase,
  userRepository,
  adminEmails,
);

export const adminUserController = new AdminUserController(listUsersUseCase, deleteUserUseCase);

export const cardController = new CardController(
  identifyCardUseCase,
  searchCardsUseCase,
  getCardDetailUseCase,
  getPriceHistoryUseCase,
  listCardPrintingsUseCase,
  getCardOwnershipUseCase,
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

export const adminController = new AdminController(syncDailyPricesUseCase);
