import { PasswordHasher } from "../../domain/auth/PasswordHasher";
import { TokenService } from "../../domain/auth/TokenService";
import { User } from "../../domain/auth/User";
import { UserRepository } from "../../domain/auth/UserRepository";
import { AppError, UnauthorizedError } from "../../shared/errors/AppError";

export interface LoginInput {
  emailOrUsername: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: User;
}

export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: LoginInput): Promise<LoginResult> {
    const identifier = input.emailOrUsername.trim();
    const user = identifier.includes("@")
      ? await this.userRepository.findByEmail(identifier)
      : await this.userRepository.findByUsername(identifier);

    if (!user) {
      throw new UnauthorizedError("Email/usuario o contraseña incorrectos", "INVALID_CREDENTIALS");
    }

    const passwordMatches = await this.passwordHasher.verify(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError("Email/usuario o contraseña incorrectos", "INVALID_CREDENTIALS");
    }

    if (!user.isEmailVerified) {
      throw new AppError("Todavía no verificaste tu email", 403, "EMAIL_NOT_VERIFIED");
    }

    const token = this.tokenService.issue(user.id!);
    return { token, user };
  }
}
