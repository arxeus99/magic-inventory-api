import cron from "node-cron";
import { SyncDailyPricesUseCase } from "../../application/pricing/SyncDailyPricesUseCase";

/** Corre todos los días a las 04:00 (hora del servidor) para no pegarle a Scryfall en horas pico. */
export function schedulePriceSnapshotJob(useCase: SyncDailyPricesUseCase): void {
  cron.schedule("0 4 * * *", async () => {
    const result = await useCase.execute();
    // eslint-disable-next-line no-console
    console.log(`[price-sync] cartas=${result.total} ok=${result.succeeded} fallidas=${result.failed}`);
  });
}
