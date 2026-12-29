import { createHash, randomBytes } from "node:crypto";

/** 256 bits al azar, en base64url. */
export function createToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Basta SHA-256 sin sal porque los tokens son aleatorios. No usar con contraseñas. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
