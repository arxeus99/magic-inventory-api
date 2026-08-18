import { UserRepository } from "../../domain/auth/UserRepository";
import { NotFoundError, ValidationError } from "../../shared/errors/AppError";

/** Borra una cuenta y, en cascada (a nivel de base de datos), todo su inventario/buscados/mazos. */
export class DeleteUserUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(userId: string, requestedByUserId: string): Promise<void> {
    if (userId === requestedByUserId) {
      throw new ValidationError("No puedes eliminar tu propia cuenta desde el panel de administración");
    }

    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError(`No se encontró el usuario ${userId}`);
    }

    await this.userRepository.delete(userId);
  }
}
