import { NextFunction, Request, Response } from "express";
import { UserRepository } from "../../../domain/auth/UserRepository";

/** Va después de jwtAuth — exige que el usuario autenticado esté en la lista de admins. */
export function requireAdmin(userRepository: UserRepository, adminEmails: Set<string>) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const user = await userRepository.findById(req.userId!);
    if (!user || !adminEmails.has(user.email)) {
      res.status(403).json({ error: { code: "FORBIDDEN", message: "No tienes permisos de administrador" } });
      return;
    }
    next();
  };
}
