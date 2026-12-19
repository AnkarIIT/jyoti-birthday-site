import { test } from "node:test";
import assert from "node:assert/strict";
import { comboMultiplier, getClassification, jumpPeakPct, TOP_SHELF_PCT } from "./scoring.js";

test("classification boundaries", () => {
  assert.equal(getClassification(200), "CERTIFIED SKY GIANT");
  assert.equal(getClassification(199), "TOP-SHELF CHALLENGER");
  assert.equal(getClassification(165), "TOP-SHELF CHALLENGER");
  assert.equal(getClassification(164), "POCKET-SIZED ICON");
  assert.equal(getClassification(145), "POCKET-SIZED ICON");
  assert.equal(getClassification(144), "FUN-SIZED LEGEND");
});

test("combo multiplier steps every five pops", () => {
  assert.equal(comboMultiplier(0), 1);
  assert.equal(comboMultiplier(4), 1);
  assert.equal(comboMultiplier(5), 1.5);
  assert.equal(comboMultiplier(9), 1.5);
  assert.equal(comboMultiplier(10), 2);
});

test("jump peak is monotonic and the top shelf is reachable", () => {
  assert.ok(jumpPeakPct(100) > jumpPeakPct(50));
  assert.ok(jumpPeakPct(100) >= TOP_SHELF_PCT);
  assert.ok(jumpPeakPct(0) > 0);
});
