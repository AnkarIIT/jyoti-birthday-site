#!/usr/bin/env node
/**
 * Fails the build if the production bundle grows past its budget.
 *
 * Bundle size is the one performance property of this site that regresses
 * silently: a new dependency, a stray import, a bigger icon set — nothing
 * breaks, the page just gets slower on the phone it is meant for. The budget
 * makes that a red build instead of a slow deploy.
 *
 * Run after `vite build`; reads dist/assets.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = join(root, "dist", "assets");

// Gzipped budgets, in kB. Baseline when this was added: JS 105 kB, CSS 8.5 kB.
// Roughly 25% headroom — enough for a new feature, not enough to hide a
// regression.
const BUDGETS = [
  { label: "JavaScript (all chunks)", ext: ".js", gzipKb: 130 },
  { label: "CSS", ext: ".css", gzipKb: 20 },
];

if (!existsSync(assetsDir)) {
  console.error("✗ No dist/assets — run `npm run build` before `npm run check:bundle`.");
  process.exit(1);
}

const files = readdirSync(assetsDir).filter((f) => f.endsWith(".js") || f.endsWith(".css"));

let failed = false;

for (const budget of BUDGETS) {
  const matching = files.filter((f) => f.endsWith(budget.ext));
  const totalRaw = matching.reduce((sum, f) => sum + readFileSync(join(assetsDir, f)).length, 0);
  const totalGzip = matching.reduce(
    (sum, f) => sum + gzipSync(readFileSync(join(assetsDir, f))).length,
    0
  );
  const gzipKb = totalGzip / 1024;
  const rawKb = totalRaw / 1024;
  const within = gzipKb <= budget.gzipKb;

  console.log(
    `  ${within ? "✓" : "✗"} ${budget.label.padEnd(24)} ${rawKb.toFixed(1)} kB raw / ` +
      `${gzipKb.toFixed(1)} kB gzip (budget ${budget.gzipKb} kB, ` +
      `${matching.length} file${matching.length === 1 ? "" : "s"})`
  );
  if (!within) failed = true;
}

// A single chunk this big means something got bundled that should not have.
const LARGEST_JS_CHUNK_KB = 250;
const largestJs = files
  .filter((f) => f.endsWith(".js"))
  .map((f) => ({ f, kb: readFileSync(join(assetsDir, f)).length / 1024 }))
  .sort((a, b) => b.kb - a.kb)[0];

if (largestJs) {
  const ok = largestJs.kb <= LARGEST_JS_CHUNK_KB;
  console.log(
    `  ${ok ? "✓" : "✗"} ${"Largest JS chunk".padEnd(24)} ${largestJs.kb.toFixed(1)} kB ` +
      `(budget ${LARGEST_JS_CHUNK_KB} kB, ${largestJs.f})`
  );
  if (!ok) failed = true;
}

if (failed) {
  console.error("\n✗ Bundle budget exceeded — something new got bundled, or a chunk got fat.");
  process.exit(1);
}

console.log("\n✓ Bundle is inside its budget.");
