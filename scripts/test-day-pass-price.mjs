import { test } from "node:test";
import assert from "node:assert/strict";
import { getDayPassCurrencies, matchesDayPassBudget, parseMaxDayPassPrice } from "../lib/dayPassPrice.ts";
import { matchesGymType } from "../lib/gymType.ts";

test("local budget includes exact maximum and decimal prices", () => {
  assert.equal(matchesDayPassBudget({dayPassPrice: 15, currency: "AUD"}, "AUD", 15), true);
  assert.equal(matchesDayPassBudget({dayPassPrice: 15.01, currency: "AUD"}, "AUD", 15), false);
  assert.equal(matchesDayPassBudget({dayPassPrice: 12.5, currency: " aud "}, "AUD", 15), true);
});
test("different currencies are not compared, even for equal amounts", () => {
  assert.equal(matchesDayPassBudget({dayPassPrice: 10, currency: "USD"}, "AUD", 15), false);
});
test("unknown, zero, free trial and week-only prices are not considered paid day passes", () => {
  for (const gym of [{dayPassPrice: null, currency: "AUD"}, {dayPassPrice: 0, currency: "AUD"},
    {dayPassPrice: 1, currency: null}, {dayPassPrice: NaN, currency: "AUD"},
    {dayPassPrice: -1, currency: "AUD"}, {weekPassPrice: 20, currency: "AUD"},
    {freeTrial: true, currency: "AUD"}]) {
    assert.equal(matchesDayPassBudget(gym, "AUD", 20), false);
  }
});
test("currency options only list known paid day pass currencies, most common first", () => {
  assert.deepEqual(getDayPassCurrencies([{dayPassPrice: 10, currency: "AUD"},
    {dayPassPrice: 14, currency: "aud"}, {dayPassPrice: 7, currency: "USD"},
    {dayPassPrice: null, currency: "EUR"}]), ["AUD", "USD"]);
  assert.deepEqual(getDayPassCurrencies([{dayPassPrice: null, currency: "AUD"}]), []);
});
test("empty, malformed and negative budgets do not filter; zero and decimals are valid", () => {
  for (const value of ["", " ", "-4", "bad", "Infinity"]) assert.equal(parseMaxDayPassPrice(value), null);
  assert.equal(parseMaxDayPassPrice("0"), 0);
  assert.equal(parseMaxDayPassPrice("15.25"), 15.25);
});
test("budget and activity filters combine, including hybrid gyms", () => {
  const rows = [
    {id: 1, type: "gym", secondary_types: ["hyrox"], dayPassPrice: 10, currency: "AUD"},
    {id: 2, type: "hyrox", dayPassPrice: 20, currency: "AUD"},
    {id: 3, type: "gym", dayPassPrice: 5, currency: "AUD"},
    {id: 4, type: "hyrox", dayPassPrice: 5, currency: "USD"},
  ];
  assert.deepEqual(rows.filter(g => matchesGymType(g, "hyrox") && matchesDayPassBudget(g, "AUD", 15)).map(g => g.id), [1]);
});

test("weekly/monthly pass filters never use daily prices or compare currencies", async () => {
  const { getPassCurrencies, matchesPassBudget } = await import("../lib/dayPassPrice.ts");
  const rows = [
    { id: 1, currency: "BZD", dayPassPrice: 25, weekPassPrice: 75, monthPassPrice: 250 },
    { id: 2, currency: "BZD", dayPassPrice: 15, weekPassPrice: 60 },
    { id: 3, currency: "USD", dayPassPrice: 25, monthPassPrice: 100 },
    { id: 4, currency: "BZD", monthPassPrice: 0 },
  ];
  assert.deepEqual(getPassCurrencies(rows, "month"), ["BZD", "USD"]);
  assert.deepEqual(rows.filter(g => matchesPassBudget(g, "month", "BZD", 250)).map(g => g.id), [1]);
  assert.deepEqual(rows.filter(g => matchesPassBudget(g, "week", "BZD", 65)).map(g => g.id), [2]);
  assert.deepEqual(rows.filter(g => matchesPassBudget(g, "month", "BZD", null)).map(g => g.id), [1]);
  assert.equal(matchesPassBudget(rows[0], "month", "BZD", 249), false);
});
