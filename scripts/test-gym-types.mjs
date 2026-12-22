import { test } from "node:test";
import assert from "node:assert/strict";
import { getGymTypes, matchesGymType, countGymTypes, isGymType } from "../lib/gymType.ts";

const runport = { id: 161618, type: "gym", secondary_types: ["hyrox"] };
const other = { id: 1, type: "hyrox" };
const traditionalGym = { id: 2, type: "gym", secondary_types: [] };
const gyms = [runport, other, traditionalGym];

test("hybrid venues retain the primary type and deduplicate categories", () => {
  assert.deepEqual(getGymTypes("gym", ["hyrox", "gym", "hyrox", "unknown"]), ["gym", "hyrox"]);
  assert.deepEqual(getGymTypes("gym", null), ["gym"]);
  assert.deepEqual(getGymTypes(null, []), []);
});
test("RUNPORT matches gym and HYROX exactly once, but not Pilates", () => {
  assert.deepEqual(gyms.filter(g => matchesGymType(g, "gym")).map(g => g.id), [161618, 2]);
  assert.deepEqual(gyms.filter(g => matchesGymType(g, "hyrox")).map(g => g.id), [161618, 1]);
  assert.equal(gyms.filter(g => matchesGymType(g, "pilates")).length, 0);
  assert.equal(gyms.filter(g => matchesGymType(g, "")).length, 3);
});
test("category counts don't multiply rows or count duplicate categories", () => {
  assert.deepEqual(countGymTypes(gyms), { gym: 2, hyrox: 2 });
  assert.deepEqual(countGymTypes([{type:"gym",secondary_types:["gym","hyrox","hyrox"]}]), {gym:1,hyrox:1});
});
test("invalid filter parameters are rejected", () => {
  assert.equal(isGymType("gym"), true);
  assert.equal(isGymType("hyrox"), true);
  assert.equal(isGymType("gym,hyrox"), false);
  assert.equal(isGymType("gym); DROP TABLE spots; --"), false);
  assert.equal(isGymType(null), false);
});
