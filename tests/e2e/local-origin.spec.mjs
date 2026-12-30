// Testy čtou právě sestavený web, nikdy nasazenou produkci (local-origin.mjs).
import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "./fixtures.mjs";
import { PROD_ORIGIN, findBypasses } from "./local-origin.mjs";

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? "s JavaScriptem" : "bez JavaScriptu", () => {
    test.use({ javaScriptEnabled });

    test("styl s produkční adresou přijde z lokálního buildu", async ({ page }) => {
      const css = page.waitForResponse((r) => r.url().startsWith(`${PROD_ORIGIN}/css/main.css`));
      await page.goto("/hledat/");
      expect(await (await css).text()).toBe(readFileSync("public/css/main.css", "utf8"));
    });
  });
}

test("mimo fixture se prohlížeč na produkci nedostane", async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await expect(page.goto(`${PROD_ORIGIN}/`)).rejects.toThrow(/ERR_NAME_NOT_RESOLVED/);
  } finally {
    await context.close();
  }
});

test("žádný spec přesměrování neobchází", () => {
  const dir = "tests/e2e";
  const self = "local-origin.spec.mjs"; // obchází ho záměrně, viz test výše
  const specs = readdirSync(dir).filter((f) => f.endsWith(".spec.mjs") && f !== self);
  expect(specs.length).toBeGreaterThan(0);
  const found = specs.flatMap((f) => findBypasses(readFileSync(`${dir}/${f}`, "utf8")).map((m) => `${f}, ${m}`));
  expect(found).toEqual([]);
});

test("kontrola obejití skutečně padá", () => {
  expect(findBypasses('import { test } from "@playwright/test";')).toHaveLength(1);
  expect(findBypasses("const c = await browser.newContext({});")).toHaveLength(1);
  expect(findBypasses("const p = await browser.newPage();")).toHaveLength(1);
  expect(findBypasses("x;\nreturn route.continue();")).toEqual([expect.stringMatching(/^řádek 2: /)]);
  expect(findBypasses("(r) => r.continue()")).toHaveLength(1);
  expect(findBypasses("return route.fallback(); // test({ page })")).toEqual([]);
});
