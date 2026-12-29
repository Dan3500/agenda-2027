import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Red de seguridad: una página o acción nueva es privada salvo que se añada aquí.
const PUBLIC = [
  "src/app/alta/page.tsx",
  "src/app/alta/actions.ts",
  "src/app/entrar/page.tsx",
  "src/app/entrar/actions.ts",
  "src/app/recuperar/page.tsx",
  "src/app/api/health/route.ts",
];
const read = (file: string) => readFileSync(file, "utf8");
const isPrivate = (file: string) => !PUBLIC.includes(file);

const pages = globSync("src/app/**/page.tsx").filter(isPrivate);
const routes = globSync("src/app/**/route.ts").filter(isPrivate);
const actions = globSync("src/**/*.{ts,tsx}").filter(
  (file) => isPrivate(file) && /^\s*["']use server["']/m.test(read(file)),
);

describe("rutas privadas", () => {
  it("encuentra páginas y acciones que revisar", () => {
    expect(pages.length).toBeGreaterThan(0);
    expect(actions.length).toBeGreaterThan(0);
  });

  it.each(pages)("%s exige sesión", (file) => {
    expect(read(file)).toContain("await requirePageSession()");
  });

  it.each([...actions, ...routes])("%s comprueba la sesión en cada función", (file) => {
    const functions = read(file).split(/^export (?=async function|const|default)/m).slice(1);
    expect(functions.length).toBeGreaterThan(0);
    for (const code of functions) expect(code).toMatch(/await (requireSession|getSession)\(\)/);
  });
});
