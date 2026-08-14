import { NextFunction, Request, Response } from "express";

/** Autenticación mínima por API key compartida, suficiente para un backend de uso personal. */
export function apiKeyAuth(expectedKey: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const providedKey = req.header("X-API-Key");
    if (providedKey !== expectedKey) {
      res.status(401).json({ error: { code: "UNAUTHORIZED", message: "API key inválida o ausente" } });
      return;
    }
    next();
  };
}
