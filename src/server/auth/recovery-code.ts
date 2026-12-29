import { randomBytes } from "node:crypto";

// Base32 de Crockford: sin I, L, O ni U, que se confunden al copiarlo a mano.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const LENGTH = 32; // 160 bits al azar

/** Con el formato que se enseña: 8 grupos de 4. */
export function createRecoveryCode(): string {
  const code = Array.from(randomBytes(LENGTH), (byte) => ALPHABET[byte % 32]).join("");
  return code.match(/.{4}/g)!.join("-");
}

/** Admite minúsculas, espacios y las confusiones típicas. Null si no puede ser un código. */
export function normalizeRecoveryCode(input: string): string | null {
  const code = input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  return code.length === LENGTH && [...code].every((char) => ALPHABET.includes(char)) ? code : null;
}
