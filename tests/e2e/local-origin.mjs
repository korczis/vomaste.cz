// Jediné místo, které ví, jak se testy drží lokálního buildu.
//
// Sestavené HTML odkazuje absolutně na produkci (base_url), takže bez
// zásahu si prohlížeč skripty, styly i cíle odkazů bere z nasazeného webu.
// Fixture (fixtures.mjs) tyhle požadavky obslouží lokálně. Co jí uteče —
// kontext založený mimo ni nebo `route.continue()` — dřív tiše dosáhlo na
// produkci: testy bez JavaScriptu tak měsíce ověřovaly nasazený web a
// 2026-12-14 spadly, protože se na něj runner nedostal. Proto prohlížeč
// produkční doménu vůbec nepřeloží a únik se pozná při prvním běhu, ne až
// při výpadku sítě.

export const PROD_ORIGIN = "https://vomaste.cz";

const host = new URL(PROD_ORIGIN).hostname;
export const NO_PRODUCTION_ARGS = [
  `--host-resolver-rules=MAP ${host} ~NOTFOUND, MAP *.${host} ~NOTFOUND`,
];

// Způsoby, jak spec obejde přesměrování. Neznámý kontext by nespadl vždy:
// bez stylů projde každá aserce, která na nich nestojí.
const BYPASSES = [
  { pattern: /from\s+["']@playwright\/test["']/, fix: "importuj test a expect z ./fixtures.mjs" },
  { pattern: /\bnewContext\s*\(/, fix: "použij fixture `page`; bez JS přes test.use({ javaScriptEnabled: false })" },
  { pattern: /\bbrowser\s*\.\s*newPage\s*\(/, fix: "použij fixture `page`" },
  { pattern: /\br(?:oute)?\s*\.\s*continue\s*\(/, fix: "použij route.fallback(), které předá požadavek fixture" },
];

export function findBypasses(source) {
  return source.split("\n").flatMap((line, i) =>
    BYPASSES.filter(({ pattern }) => pattern.test(line)).map(({ fix }) => `řádek ${i + 1}: ${fix}`));
}
