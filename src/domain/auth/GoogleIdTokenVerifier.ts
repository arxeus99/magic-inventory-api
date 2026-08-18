export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string | null;
}

/** Puerto: valida un ID token emitido por Google Identity Services y extrae el perfil. */
export interface GoogleIdTokenVerifier {
  /** Lanza si el token es inválido, expiró, o no fue emitido para nuestro Client ID. */
  verify(idToken: string): Promise<GoogleProfile>;
}
