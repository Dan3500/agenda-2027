import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
const findSession = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => jar }));
vi.mock("../db/client", () => ({ getDb: () => ({}) }));
vi.mock("./sessions", () => ({ SESSION_DAYS: 400, findSession }));

async function load(env: string) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", env);
  return import("./session-cookie");
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("cookie de sesión", () => {
  it("en producción es HttpOnly, Secure, SameSite y dura 400 días", async () => {
    const { setSessionCookie } = await load("production");
    await setSessionCookie("token");
    expect(jar.set).toHaveBeenCalledWith("__Host-agenda_session", "token", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 34_560_000,
    });
  });

  it("requireSession falla sin cookie, sin consultar la base de datos", async () => {
    const { requireSession } = await load("production");
    await expect(requireSession()).rejects.toThrow("Sesión no válida");
    expect(findSession).not.toHaveBeenCalled();
  });

  it("requireSession falla si la sesión no existe y no renueva la cookie", async () => {
    const { requireSession } = await load("production");
    jar.get.mockReturnValue({ value: "falso" });
    findSession.mockResolvedValue(null);
    await expect(requireSession()).rejects.toThrow("Sesión no válida");
    expect(jar.set).not.toHaveBeenCalled();
  });

  it("requireSession renueva la cookie con el mismo token", async () => {
    const { requireSession } = await load("production");
    const session = { tokenHash: "h", userId: 1 };
    jar.get.mockReturnValue({ value: "token" });
    findSession.mockResolvedValue(session);
    expect(await requireSession()).toEqual(session);
    expect(jar.set.mock.calls[0]?.slice(0, 2)).toEqual(["__Host-agenda_session", "token"]);
  });

  it("getSession no escribe cookies", async () => {
    const { getSession } = await load("production");
    jar.get.mockReturnValue({ value: "token" });
    findSession.mockResolvedValue({ tokenHash: "h", userId: 1 });
    expect(await getSession()).not.toBeNull();
    expect(jar.set).not.toHaveBeenCalled();
  });
});
