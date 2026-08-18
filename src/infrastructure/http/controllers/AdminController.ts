import { Request, Response } from "express";
import { SyncDailyPricesUseCase } from "../../../application/pricing/SyncDailyPricesUseCase";

/**
 * Endpoints de mantenimiento manual. Útiles para forzar el refresco de precios/
 * legalidades sin esperar al cron diario (p.ej. justo después de una migración
 * que añade un campo nuevo a Card, como legalities).
 */
export class AdminController {
  constructor(private readonly syncDailyPricesUseCase: SyncDailyPricesUseCase) {}

  syncPrices = async (_req: Request, res: Response): Promise<void> => {
    const result = await this.syncDailyPricesUseCase.execute();
    res.json(result);
  };
}
