import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMapViewport } from "../lib/mapViewport.ts";

const parse = (overrides = {}) => parseMapViewport(new URLSearchParams({
  south: "48.7", north: "49.05", west: "2.1", east: "2.6", zoom: "12",
  ...overrides,
}));

test("ordinary detailed viewport has a 500-marker limit", () => {
  const result = parse();
  assert.ok(result);
  assert.equal(result.limit, 500);
  assert.ok(Math.abs(result.longitudeRanges[0].west - 2.1) < 1e-8);
  assert.equal(result.longitudeRanges.length, 1);
});

test("whole-world requests only return clusters at normal world zoom", () => {
  const result = parse({ south: "-89", north: "89", west: "-200", east: "200", zoom: "3" });
  assert.ok(result);
  assert.equal(result.limit, 1000);
  assert.deepEqual(result.longitudeRanges, [{ west: -180, east: 180 }]);
});

test("reject forged high zoom with a world-sized or overly broad viewport", () => {
  assert.equal(parse({ west: "-180", east: "180" }), null);
  assert.equal(parse({ south: "0", north: "9" }), null);
});

test("split a viewport crossing the antimeridian", () => {
  const result = parse({ west: "179", east: "181" });
  assert.ok(result);
  assert.deepEqual(result.longitudeRanges, [{ west: 179, east: 180 }, { west: -180, east: -179 }]);
});

test("reject missing, malformed or reversed coordinates and invalid zoom", () => {
  assert.equal(parse({ north: "" }), null);
  assert.equal(parse({ west: "NaN" }), null);
  assert.equal(parse({ east: "-3" }), null);
  assert.equal(parse({ zoom: "23" }), null);
  assert.equal(parse({ zoom: "12.5" }), null);
  assert.equal(parse({ south: "91" }), null);
});
