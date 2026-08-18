import { User } from "../../domain/auth/User";
import { UserRepository } from "../../domain/auth/UserRepository";

export class ListUsersUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  execute(): Promise<User[]> {
    return this.userRepository.listAll();
  }
}
