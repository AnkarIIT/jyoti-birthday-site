#!/usr/bin/env node
/**
 * Fails the build if files required to produce a working site are missing.
 *
 * Guards against the failure mode where essential assets (fonts, OG image,
 * Vite config, scoring rules) are left untracked and a fresh clone silently
 * produces a broken deploy.
 */
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const REQUIRED_PATHS = [
  "vite.config.js",
  "index.html",
  "src/main.jsx",
  "src/App.jsx",
  "src/content.js",
  "src/styles/index.css",
  "src/utils/scoring.js",
  "src/utils/scoring.test.js",
  "public/og-image.jpg",
  "public/fonts/OFL.txt",
  "src/assets/fonts/dm-sans-400900-normal-latin.woff2",
  "src/assets/fonts/dm-mono-400-normal-latin.woff2",
  "src/assets/fonts/playfair-display-400700-normal-latin.woff2",
];

const missing = REQUIRED_PATHS.filter((p) => !existsSync(resolve(root, p)));

if (missing.length > 0) {
  console.error("✗ Site is not buildable — missing required files:\n");
  for (const p of missing) console.error(`    ${p}`);
  console.error(
    "\n  These must be committed (they are needed to build/deploy), not left untracked."
  );
  process.exit(1);
}

console.log(`✓ Buildable check passed (${REQUIRED_PATHS.length} required files present).`);
