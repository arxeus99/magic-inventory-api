import jwt from "jsonwebtoken";
import { TokenService } from "../../domain/auth/TokenService";

const EXPIRES_IN = "30d";

export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  issue(userId: string): string {
    return jwt.sign({ sub: userId }, this.secret, { expiresIn: EXPIRES_IN });
  }

  verify(token: string): string | null {
    try {
      const payload = jwt.verify(token, this.secret);
      if (typeof payload === "object" && typeof payload.sub === "string") {
        return payload.sub;
      }
      return null;
    } catch {
      return null;
    }
  }
}
