import { Request, Response } from "express";
import { DeleteUserUseCase } from "../../../application/auth/DeleteUserUseCase";
import { ListUsersUseCase } from "../../../application/auth/ListUsersUseCase";
import { serializeAdminUser } from "../serializers";

/** Panel de superadministrador: listar y eliminar cuentas de usuario. */
export class AdminUserController {
  constructor(
    private readonly listUsersUseCase: ListUsersUseCase,
    private readonly deleteUserUseCase: DeleteUserUseCase,
  ) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    const users = await this.listUsersUseCase.execute();
    res.json({ users: users.map(serializeAdminUser) });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.deleteUserUseCase.execute(req.params.id, req.userId!);
    res.status(204).send();
  };
}
