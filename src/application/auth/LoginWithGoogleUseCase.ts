import { GoogleIdTokenVerifier } from "../../domain/auth/GoogleIdTokenVerifier";
import { TokenService } from "../../domain/auth/TokenService";
import { User } from "../../domain/auth/User";
import { UserRepository } from "../../domain/auth/UserRepository";

export interface LoginWithGoogleResult {
  token: string;
  user: User;
}

/** Slug simple a partir de la parte local del email o el nombre de Google, para usar como username inicial. */
function slugify(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // quita acentos tras la descomposición NFD
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return slug || "usuario";
}

export class LoginWithGoogleUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly googleVerifier: GoogleIdTokenVerifier,
    private readonly tokenService: TokenService,
  ) {}

  async execute(idToken: string): Promise<LoginWithGoogleResult> {
    const profile = await this.googleVerifier.verify(idToken);

    let user = await this.userRepository.findByGoogleId(profile.googleId);

    if (!user) {
      const existingByEmail = await this.userRepository.findByEmail(profile.email);
      if (existingByEmail) {
        // Cuenta ya existente con ese email (creada antes de pasar a login solo con Google) — la vinculamos.
        existingByEmail.linkGoogleId(profile.googleId);
        existingByEmail.markEmailVerified();
        user = await this.userRepository.save(existingByEmail);
      } else {
        const username = await this.deriveUniqueUsername(profile.email, profile.name);
        const created = User.create({
          email: profile.email,
          username,
          googleId: profile.googleId,
          emailVerifiedAt: new Date(),
        });
        user = await this.userRepository.save(created);
      }
    }

    const token = this.tokenService.issue(user.id!);
    return { token, user };
  }

  private async deriveUniqueUsername(email: string, name: string | null): Promise<string> {
    const base = slugify(name || email.split("@")[0]);
    let candidate = base;
    let suffix = 1;
    while (await this.userRepository.findByUsername(candidate)) {
      suffix += 1;
      candidate = `${base}${suffix}`;
    }
    return candidate;
  }
}
