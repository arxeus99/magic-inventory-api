import { OAuth2Client } from "google-auth-library";
import { GoogleIdTokenVerifier, GoogleProfile } from "../../domain/auth/GoogleIdTokenVerifier";
import { ValidationError } from "../../shared/errors/AppError";

export class GoogleAuthLibraryVerifier implements GoogleIdTokenVerifier {
  private readonly client: OAuth2Client;

  constructor(private readonly clientId: string) {
    this.client = new OAuth2Client(clientId);
  }

  async verify(idToken: string): Promise<GoogleProfile> {
    let ticket;
    try {
      ticket = await this.client.verifyIdToken({ idToken, audience: this.clientId });
    } catch {
      throw new ValidationError("El token de Google no es válido o expiró");
    }

    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      throw new ValidationError("El token de Google no trae los datos esperados");
    }
    if (!payload.email_verified) {
      throw new ValidationError("Tu cuenta de Google no tiene el email verificado");
    }

    return { googleId: payload.sub, email: payload.email, name: payload.name ?? null };
  }
}
