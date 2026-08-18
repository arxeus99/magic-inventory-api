import { env } from "./env";
import {
  adminController,
  authController,
  cardController,
  deckController,
  inventoryController,
  preconDeckController,
  syncDailyPricesUseCase,
  tokenService,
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
  adminController,
  tokenService,
  env.API_KEY,
);

schedulePriceSnapshotJob(syncDailyPricesUseCase);

app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Magic Inventory API escuchando en http://localhost:${env.PORT}`);
});
