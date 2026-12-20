# Jyoti.exe — Birthday Website

A mobile-first, playful birthday microsite built with React, Framer Motion and Vite.
Touch and mouse friendly, with reduced-motion support.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

```bash
npm test        # scoring + storage rules (node:test, no extra dependencies)
npm run build   # production files in dist/
npm run check   # the full gate: buildable → lint → test → build (same as CI)
npm run format  # Prettier over the repo
```

Deploy the `dist/` folder to Vercel, Netlify, or any static host.

## What's on the site

1. **Hero** — "Unlock the Chaos" greeting
2. **The Case File** — stats and a live roast generator
3. **Sky Rise: Balloon Blitz** — pop balloons for 30 seconds, combos multiply the score
4. **Birthday Ceremony** — blow out the candles
5. **Play Zone** — "Reach the Top Shelf" charge-and-jump game
6. **Height Investigation** — guess Jyoti's height, watch the ruler reveal the real 160 cm (5'3")
7. **Plot Twist** — the personal letter
8. **Final** — confetti and a shareable PNG certificate (Download / Share)

High scores, best combos and the mute preference are saved in `localStorage`.
The certificate falls back to those saved bests after a reload.

## Personalize before sharing

- **Letter:** edit `LETTER` in `src/content.js`.
- **Roasts / heading copy:** the `ROASTS` array in `src/content.js`, and the section text in
  `src/sections/*.jsx`.
- **Height Investigation:** the real height (160 cm / 5'3") and comparison objects live in
  `src/data/comparisonObjects.js`.
- **Hero photo:** the portrait is a designed placeholder. Replace the `.portrait-placeholder`
  block in `src/sections/Hero.jsx` with an `<img src="/photos/jyoti-1.jpg" ... />` and style it in
  `src/styles/hero.css`.

## Project layout

```
src/
  main.jsx            entry: migrate storage, mount <App />
  App.jsx             shell: topbar, reading progress, confetti, section order
  content.js          all personal copy (roasts, letter)
  data/               catalogue data (height comparison objects)
  sections/           Hero, CaseFile, CakeSection, LetterSection, FinalSection
  components/         games, certificate, confetti, error boundary
  hooks/              usePersistentState, useHighScore, useReducedMotion
  styles/             split from one stylesheet; index.css imports them in cascade order
  utils/              scoring, storage, sound (+ tests)
```

## Notes

- Sound effects are synthesised in-browser with the Web Audio API; no audio files.
- The mute button persists across reloads.
- Games are playable with mouse, touch and keyboard (tab + Enter on balloons, Space to charge the jump).
- Fonts are self-hosted: DM Sans, DM Mono and Playfair Display live in `src/assets/fonts/` as woff2,
  so Vite fingerprints them (immutable caching, no stale-font risk after an update) and the page
  never waits on a third-party CDN. The certificate canvas draws with the real faces.
  Their SIL Open Font License text ships with the site at `public/fonts/OFL.txt`.
- Social preview: `public/og-image.jpg` (1200×630, a capture of the hero) is wired up via
  `og:image` / `twitter:image`. Most platforms resolve the relative path; if one doesn't,
  set `content` to the full `https://your-domain/og-image.jpg` in `index.html`.
- Animations respect `prefers-reduced-motion`: CSS motion is disabled by the media query,
  Framer Motion by `<MotionConfig reducedMotion="user">`, and the two games scale down their effects.
- Buttons and links meet a 44px touch target on mobile.
