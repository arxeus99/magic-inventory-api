import { env } from "./env";
import { cardController, inventoryController, syncDailyPricesUseCase } from "./container";
import { createApp } from "./infrastructure/http/app";
import { schedulePriceSnapshotJob } from "./infrastructure/jobs/priceSnapshotCron";

const app = createApp(cardController, inventoryController, env.API_KEY);

schedulePriceSnapshotJob(syncDailyPricesUseCase);

app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Magic Inventory API escuchando en http://localhost:${env.PORT}`);
});
