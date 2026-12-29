import { expect } from "@playwright/test";
import { enrolledDevice, newLink, test } from "./helpers";

const nonceOf = (policy: string | undefined) => policy?.match(/'nonce-([^']+)'/)?.[1];

test("todas las páginas llevan una política de contenido distinta en cada visita", async ({ page }) => {
  await enrolledDevice(page);
  const seen = new Set<string>();
  const paths = ["/", "/ajustes", "/dispositivos", "/codigo", "/recuperar", "/alta", "/alta", "/no-existe"];
  for (const path of paths) {
    const policy = (await page.goto(path))?.headers()["content-security-policy"];
    expect(policy, path).toContain("'strict-dynamic'");
    expect(policy, path).not.toContain("unsafe");
    seen.add(nonceOf(policy)!);
  }
  expect(seen.size).toBe(paths.length);
});

test("el navegador no ejecuta un script colado en la página", async ({ browser }) => {
  await newLink();
  // Página propia: aquí sí se espera que la política bloquee.
  const page = await (await browser.newContext()).newPage();
  await page.route("**/recuperar", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      "</h1>",
      '</h1><script>window.colado = "script"</script><img src="x" onerror="window.colado = \'atributo\'">',
    );
    await route.fulfill({ response, body });
  });
  await page.goto("http://localhost:3100/recuperar");
  await expect(page.getByLabel("Código de recuperación")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => (window as { colado?: string }).colado)).toBeUndefined();
});

test("una dirección inexistente muestra una página propia", async ({ page }) => {
  await page.goto("/no-existe");
  await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
});
