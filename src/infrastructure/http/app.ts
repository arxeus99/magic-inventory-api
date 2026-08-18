import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { TokenService } from "../../domain/auth/TokenService";
import { AdminController } from "./controllers/AdminController";
import { AuthController } from "./controllers/AuthController";
import { CardController } from "./controllers/CardController";
import { DeckController } from "./controllers/DeckController";
import { InventoryController } from "./controllers/InventoryController";
import { PreconDeckController } from "./controllers/PreconDeckController";
import { WishlistController } from "./controllers/WishlistController";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiKeyAuth } from "./middleware/apiKeyAuth";
import { jwtAuth } from "./middleware/jwtAuth";
import { adminRoutes } from "./routes/adminRoutes";
import { authRoutes } from "./routes/authRoutes";
import { cardRoutes } from "./routes/cardRoutes";
import { deckRoutes } from "./routes/deckRoutes";
import { inventoryRoutes } from "./routes/inventoryRoutes";
import { preconDeckRoutes } from "./routes/preconDeckRoutes";
import { wishlistRoutes } from "./routes/wishlistRoutes";

export function createApp(
  authController: AuthController,
  cardController: CardController,
  inventoryController: InventoryController,
  deckController: DeckController,
  wishlistController: WishlistController,
  preconDeckController: PreconDeckController,
  adminController: AdminController,
  tokenService: TokenService,
  apiKey: string,
): Express {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(pinoHttp());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/auth", authRoutes(authController, tokenService));

  app.use("/cards", jwtAuth(tokenService), cardRoutes(cardController));
  app.use("/inventory", jwtAuth(tokenService), inventoryRoutes(inventoryController));
  app.use("/decks", jwtAuth(tokenService), deckRoutes(deckController));
  app.use("/wishlist", jwtAuth(tokenService), wishlistRoutes(wishlistController));
  app.use("/precon-decks", jwtAuth(tokenService), preconDeckRoutes(preconDeckController));
  app.use("/admin", apiKeyAuth(apiKey), adminRoutes(adminController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
