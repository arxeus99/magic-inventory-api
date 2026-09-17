import { Request, Response } from "express";
import { BackfillImageHashesUseCase } from "../../../application/catalog/BackfillImageHashesUseCase";
import { SyncDailyPricesUseCase } from "../../../application/pricing/SyncDailyPricesUseCase";

/**
 * Endpoints de mantenimiento manual. Útiles para forzar el refresco de precios/
 * legalidades sin esperar al cron diario (p.ej. justo después de una migración
 * que añade un campo nuevo a Card, como legalities).
 */
export class AdminController {
  constructor(
    private readonly syncDailyPricesUseCase: SyncDailyPricesUseCase,
    private readonly backfillImageHashesUseCase: BackfillImageHashesUseCase,
  ) {}

  syncPrices = async (_req: Request, res: Response): Promise<void> => {
    const result = await this.syncDailyPricesUseCase.execute();
    res.json(result);
  };

  // Repetir esta llamada hasta que moreRemaining sea false para indexar todo lo cacheado.
  backfillImageHashes = async (_req: Request, res: Response): Promise<void> => {
    const result = await this.backfillImageHashesUseCase.execute();
    res.json(result);
  };
}
