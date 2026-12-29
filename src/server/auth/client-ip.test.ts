import { expect, it } from "vitest";
import { clientIp } from "./client-ip";

it.each([
  ["203.0.113.7", "203.0.113.7"],
  ["1.1.1.1, 203.0.113.7", "203.0.113.7"],
  ["", "desconocida"],
])("X-Forwarded-For %j → %s", (value, expected) => {
  expect(clientIp(new Headers({ "x-forwarded-for": value }))).toBe(expected);
});
