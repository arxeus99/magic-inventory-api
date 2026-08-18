import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { CardController } from "./controllers/CardController";
import { DeckController } from "./controllers/DeckController";
import { InventoryController } from "./controllers/InventoryController";
import { WishlistController } from "./controllers/WishlistController";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiKeyAuth } from "./middleware/apiKeyAuth";
import { cardRoutes } from "./routes/cardRoutes";
import { deckRoutes } from "./routes/deckRoutes";
import { inventoryRoutes } from "./routes/inventoryRoutes";
import { wishlistRoutes } from "./routes/wishlistRoutes";

export function createApp(
  cardController: CardController,
  inventoryController: InventoryController,
  deckController: DeckController,
  wishlistController: WishlistController,
  apiKey: string,
): Express {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(pinoHttp());

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/cards", apiKeyAuth(apiKey), cardRoutes(cardController));
  app.use("/inventory", apiKeyAuth(apiKey), inventoryRoutes(inventoryController));
  app.use("/decks", apiKeyAuth(apiKey), deckRoutes(deckController));
  app.use("/wishlist", apiKeyAuth(apiKey), wishlistRoutes(wishlistController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
