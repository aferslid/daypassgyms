import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Compile the shared TS helpers using the project's existing TypeScript dependency.
const root = fileURLToPath(new URL("../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "daypass-city-types-"));
after(() => rmSync(dir, { recursive: true, force: true }));
execFileSync(process.execPath, [
  join(root, "node_modules/typescript/bin/tsc"),
  "lib/cityAliases.ts", "lib/gymType.ts", "lib/slugify.ts",
  "--outDir", dir, "--target", "es2020", "--module", "commonjs", "--skipLibCheck",
], { cwd: root });
const require = createRequire(import.meta.url);
const { countCityActivities, groupCanonicalCities, resolveCitySlug } = require(join(dir, "cityAliases.js"));
const { slugify } = require(join(dir, "slugify.js"));

test("country activity counts filter cities and count hybrid venues once", () => {
  const rows = [
    { city: "Seoul", type: "gym", secondary_types: ["hyrox"] },
    { city: "Seoul", type: "gym" },
    { city: "Busan", type: "gym" },
    { city: "Busan", type: "boxing" },
    { city: null, type: "gym" },
  ];
  const counts = countCityActivities("KR", rows);
  assert.deepEqual(counts, { seoul: { gym: 2, hyrox: 1 }, busan: { gym: 1, boxing: 1 } });
  const cities = groupCanonicalCities("KR", rows);
  assert.deepEqual(cities, [["Busan", 2], ["Seoul", 2]]);
  const hyroxCities = cities.map(([name]) => [
    name, counts[resolveCitySlug("KR", slugify(name))]?.hyrox ?? 0,
  ]).filter(([, count]) => count > 0);
  assert.deepEqual(hyroxCities, [["Seoul", 1]]);
});

test("city aliases share the same activity counts as the canonical directory", () => {
  const rows = [
    { city: "Colombo", type: "gym" },
    { city: "Nugegoda", type: "gym", secondary_types: ["hyrox", "hyrox"] },
    { city: "Kalubowila", type: "hyrox" },
  ];
  assert.deepEqual(countCityActivities("LK", rows), { colombo: { gym: 2, hyrox: 2 } });
  assert.deepEqual(groupCanonicalCities("LK", rows), [["Colombo", 3]]);
});
