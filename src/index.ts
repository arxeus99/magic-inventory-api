import { adminEmails, env } from "./env";
import {
  adminController,
  adminUserController,
  authController,
  cardController,
  deckController,
  inventoryController,
  matchController,
  preconDeckController,
  syncDailyPricesUseCase,
  tokenService,
  userRepository,
  wishlistController,
} from "./container";
import { createApp } from "./infrastructure/http/app";
import { schedulePriceSnapshotJob } from "./infrastructure/jobs/priceSnapshotCron";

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

schedulePriceSnapshotJob(syncDailyPricesUseCase);

app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Magic Inventory API escuchando en http://localhost:${env.PORT}`);
});
