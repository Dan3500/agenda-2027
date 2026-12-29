import { expect, it } from "vitest";
import { browserName, deviceName } from "./device-name";

it.each([
  ["Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari", "iPhone"],
  ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", "Mac"],
  ["Mozilla/5.0 (Linux; Android 16) Chrome", "Android"],
  ["", "Dispositivo"],
  [null, "Dispositivo"],
])("%s → %s", (userAgent, expected) => {
  expect(deviceName(userAgent)).toBe(expected);
});

it.each([
  ["(Macintosh) AppleWebKit/537.36 Chrome/159.0.0.0 Safari/537.36", "Chrome"],
  ["(Windows NT 10.0) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0", "Edge"],
  ["(iPhone) AppleWebKit/605.1.15 CriOS/159.0 Mobile Safari/604.1", "Chrome"],
  ["(iPhone) AppleWebKit/605.1.15 Version/26.0 Mobile Safari/604.1", "Safari"],
  [null, null],
])("navegador de %s → %s", (userAgent, expected) => {
  expect(browserName(userAgent)).toBe(expected);
});
