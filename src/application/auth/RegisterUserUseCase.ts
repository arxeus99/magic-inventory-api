import { PasswordHasher } from "../../domain/auth/PasswordHasher";
import { User } from "../../domain/auth/User";
import { UserRepository } from "../../domain/auth/UserRepository";
import { ConflictError } from "../../shared/errors/AppError";
import { VerificationCodeService } from "./VerificationCodeService";

export interface RegisterUserInput {
  email: string;
  username: string;
  password: string;
}

export interface RegisterUserResult {
  email: string;
}

/**
 * Registra una cuenta nueva y envía un código de verificación de un solo uso al
 * email indicado. La cuenta queda sin verificar (y no se puede usar para hacer
 * login) hasta que se confirme el código con VerifyEmailUseCase.
 *
 * Si ya existe una cuenta con ese email pero todavía no se verificó (un registro
 * incompleto anterior), se reutiliza en vez de bloquear — permite corregir un typo
 * en el usuario/contraseña y pedir un código nuevo sin quedar atascado.
 */
export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly verificationCodeService: VerificationCodeService,
  ) {}

  async execute(input: RegisterUserInput): Promise<RegisterUserResult> {
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim();

    const existingByEmail = await this.userRepository.findByEmail(email);
    if (existingByEmail?.isEmailVerified) {
      throw new ConflictError("Ya existe una cuenta verificada con ese email", "EMAIL_TAKEN");
    }

    const existingByUsername = await this.userRepository.findByUsername(username);
    if (existingByUsername && existingByUsername.id !== existingByEmail?.id) {
      throw new ConflictError("Ese nombre de usuario ya está en uso", "USERNAME_TAKEN");
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    const user = existingByEmail
      ? User.create({ ...existingByEmail.toProps(), username, passwordHash })
      : User.create({ email, username, passwordHash, emailVerifiedAt: null });

    const savedUser = await this.userRepository.save(user);
    await this.verificationCodeService.issueAndSend(savedUser);

    return { email: savedUser.email };
  }
}
