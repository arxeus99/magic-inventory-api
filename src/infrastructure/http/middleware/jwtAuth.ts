import { NextFunction, Request, Response } from "express";
import { TokenService } from "../../../domain/auth/TokenService";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/** Exige un JWT válido en `Authorization: Bearer <token>` y expone req.userId. */
export function jwtAuth(tokenService: TokenService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.header("Authorization");
    const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;

    const userId = token ? tokenService.verify(token) : null;
    if (!userId) {
      res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Sesión inválida o caducada" } });
      return;
    }

    req.userId = userId;
    next();
  };
}
