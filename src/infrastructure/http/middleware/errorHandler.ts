import { NextFunction, Request, Response } from "express";
import { AppError } from "../../../shared/errors/AppError";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
    return;
  }

  (req as unknown as { log?: { error: (obj: unknown, msg: string) => void } }).log?.error(
    { err },
    "Error no controlado",
  );
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Error interno del servidor" } });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Ruta no encontrada" } });
}
