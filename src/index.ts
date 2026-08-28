import { createServer } from "node:http";
import { adminEmails, env } from "./env";
import {
  adminController,
  adminUserController,
  applyMatchActionUseCase,
  authController,
  cardController,
  deckController,
  getMatchStateUseCase,
  inventoryController,
  matchBroadcaster,
  matchController,
  preconDeckController,
  syncDailyPricesUseCase,
  tokenService,
  userRepository,
  wishlistController,
} from "./container";
import { createApp } from "./infrastructure/http/app";
import { schedulePriceSnapshotJob } from "./infrastructure/jobs/priceSnapshotCron";
import { createSocketServer } from "./infrastructure/realtime/socketServer";

const app = createApp(
  authController,
  cardController,
  inventoryController,
  deckController,
  wishlistController,
  preconDeckController,
  matchController,
  adminController,
  adminUserController,
  tokenService,
  userRepository,
  adminEmails,
  env.API_KEY,
);

// Servidor HTTP explícito (en vez de app.listen directo) para poder montar el
// servidor de sockets de partidas en tiempo real sobre el mismo puerto.
const httpServer = createServer(app);
createSocketServer(httpServer, tokenService, applyMatchActionUseCase, getMatchStateUseCase, matchBroadcaster);

schedulePriceSnapshotJob(syncDailyPricesUseCase);

httpServer.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Magic Inventory API escuchando en http://localhost:${env.PORT}`);
});
