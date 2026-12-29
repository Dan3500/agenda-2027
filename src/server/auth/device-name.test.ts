import { expect, it } from "vitest";
import { deviceName } from "./device-name";

it.each([
  ["Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari", "iPhone"],
  ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", "Mac"],
  ["Mozilla/5.0 (Linux; Android 16) Chrome", "Android"],
  ["", "Dispositivo"],
  [null, "Dispositivo"],
])("%s → %s", (userAgent, expected) => {
  expect(deviceName(userAgent)).toBe(expected);
});
