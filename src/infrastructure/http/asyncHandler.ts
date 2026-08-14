import { NextFunction, Request, Response } from "express";

type Handler = (req: Request, res: Response) => Promise<void>;

/** Envuelve un handler async para que sus rechazos lleguen al errorHandler de Express. */
export function asyncHandler(handler: Handler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    handler(req, res).catch(next);
  };
}
