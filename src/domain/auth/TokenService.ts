/** Puerto: emisión/verificación de tokens de sesión (JWT en la implementación actual). */
export interface TokenService {
  issue(userId: string): string;
  /** Devuelve el userId si el token es válido y no expiró, o null si no. */
  verify(token: string): string | null;
}
