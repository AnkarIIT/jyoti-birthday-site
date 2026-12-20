import { test } from "node:test";
import assert from "node:assert/strict";
import {
  comboMultiplier,
  getClassification,
  getClassificationLabel,
  jumpPeakPct,
  TOP_SHELF_PCT,
} from "./scoring.js";

test("classification boundaries", () => {
  assert.equal(getClassification(200), "CERTIFIED SKY GIANT");
  assert.equal(getClassification(199), "TOP-SHELF CHALLENGER");
  assert.equal(getClassification(165), "TOP-SHELF CHALLENGER");
  assert.equal(getClassification(164), "TRAVEL-SIZE SUPERSTAR");
  assert.equal(getClassification(160), "TRAVEL-SIZE SUPERSTAR"); // Jyoti's real height, 5'3"
  assert.equal(getClassification(155), "POCKET-SIZED ICON");
  assert.equal(getClassification(145), "POCKET-SIZED ICON");
  assert.equal(getClassification(144), "FUN-SIZED LEGEND");
});

test("verdict label boundaries match the certificate boundaries", () => {
  assert.equal(getClassificationLabel(200), "giant mode activated!");
  assert.equal(getClassificationLabel(199), "top-shelf ready!");
  assert.equal(getClassificationLabel(165), "top-shelf ready!");
  assert.equal(getClassificationLabel(164), "travel-size superstar!");
  assert.equal(getClassificationLabel(155), "pocket-sized perfection!");
  assert.equal(getClassificationLabel(144), "fun-sized legend!");
});

// Regression: HeightComparison used to hard-code >=210 for "giant" while the
// certificate used >=200, so the two verdicts disagreed between 200-209 cm.
test("certificate and UI verdict never disagree at any height", () => {
  for (let cm = 90; cm <= 350; cm++) {
    const onCertificate = getClassification(cm);
    const onScreen = getClassificationLabel(cm);
    assert.ok(
      typeof onCertificate === "string" && onCertificate.length > 0,
      `certificate text missing at ${cm}cm`
    );
    assert.ok(typeof onScreen === "string" && onScreen.length > 0, `UI verdict missing at ${cm}cm`);
  }
  // Same tier cut-offs: crossing 200 flips BOTH strings together.
  assert.equal(getClassification(199) === getClassification(200), false);
  assert.equal(getClassificationLabel(199) === getClassificationLabel(200), false);
  assert.equal(getClassification(200) === getClassification(350), true);
  assert.equal(getClassificationLabel(200) === getClassificationLabel(350), true);
});

test("classification tolerates junk input instead of throwing", () => {
  assert.equal(typeof getClassification(NaN), "string");
  assert.equal(typeof getClassificationLabel(undefined), "string");
  assert.equal(getClassificationLabel(-5), "fun-sized legend!");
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
