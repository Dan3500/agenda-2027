/**
 * Se usa la última dirección de X-Forwarded-For, la que añade el proxy de
 * Hostinger. Las anteriores las puede inventar quien hace la petición.
 */
export function clientIp(headers: Pick<Headers, "get">): string {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "desconocida";
}
