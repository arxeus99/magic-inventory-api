/**
 * Puerto: calcula un hash perceptual (perceptual hash) de una imagen — no criptográfico,
 * pensado para que dos imágenes visualmente parecidas den hashes con poca distancia de
 * Hamming entre sí (a diferencia de un hash criptográfico, donde un pixel de diferencia
 * cambia el hash entero). Es la base del reconocimiento de cartas por foto: se compara el
 * hash de la foto contra los hashes precalculados de las cartas ya cacheadas.
 */
export interface ImageHasher {
  /** Devuelve el hash como string hexadecimal de longitud fija. */
  hash(imageBuffer: Buffer): Promise<string>;
}
