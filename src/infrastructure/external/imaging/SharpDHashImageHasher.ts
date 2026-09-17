import sharp from "sharp";
import { ImageHasher } from "../../../domain/catalog/ImageHasher";

// 9x8: una fila de 9 píxeles da 8 comparaciones horizontales; 8 filas → 64 bits (16 hex).
const HASH_WIDTH = 9;
const HASH_HEIGHT = 8;

/**
 * Implementación de ImageHasher con "difference hash" (dHash): reduce la imagen a una
 * cuadrícula diminuta en escala de grises y codifica, por cada píxel, si es más claro que
 * su vecino de la derecha. Es barato de calcular, tolera bien compresión JPEG/reescalado
 * (justo lo que le pasa a una foto de móvil frente a la imagen de Scryfall) y, a diferencia
 * de un hash criptográfico, imágenes parecidas dan hashes con poca distancia de Hamming —
 * que es lo que permite el "vecino más cercano" del reconocimiento por foto.
 */
export class SharpDHashImageHasher implements ImageHasher {
  async hash(imageBuffer: Buffer): Promise<string> {
    const { data } = await sharp(imageBuffer)
      .grayscale()
      .resize(HASH_WIDTH, HASH_HEIGHT, { fit: "fill" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    let bits = "";
    for (let y = 0; y < HASH_HEIGHT; y++) {
      for (let x = 0; x < HASH_WIDTH - 1; x++) {
        const left = data[y * HASH_WIDTH + x];
        const right = data[y * HASH_WIDTH + x + 1];
        bits += left > right ? "1" : "0";
      }
    }

    let hex = "";
    for (let i = 0; i < bits.length; i += 4) {
      hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    }
    return hex;
  }
}
