# Jyoti.exe — Birthday Website

A mobile-first, playful birthday microsite built with React, Framer Motion and GSAP.
Works best on phone or laptop — every interaction is touch and mouse friendly, with reduced-motion support.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

## What's on the site

1. **Hero** — "Unlock the Chaos" greeting
2. **Sky Rise: Balloon Blitz** — an interactive height-theme-ish game where Jyoti pops birthday balloons mid-air (tap to pop, combo scoring, 30-second timer, works on phone + laptop)
3. **The Case File** — stats, live roast generator
4. **Birthday Ceremony** — blow out the candles
5. **Play Zone** — "Reach the Top Shelf" physics jump game
6. **Height Analysis** — interactive ruler + comparisons
7. **Plot Twist** — personal letter
8. **Final** — confetti + shareable certificate generator

## Personalize before sharing

Edit the letter text in the `letter-message` section of `src/main.jsx`. The current wording is a starter draft; replace it with your own memories and inside jokes.

## Hero photo placeholder

The large hero portrait uses a designed placeholder. To use a real photo there, replace the `.portrait-placeholder` block in `src/main.jsx` with an `<img src="/photos/jyoti-1.jpg" ... />` element and style it in `src/style.css`.

## Build for deployment

```bash
npm run build
```

The production site is generated in `dist/`. Deploy that folder to Vercel, Netlify, or another static host.

## Notes

- The sound button is a visual mute toggle; pop/jump sounds are synthesised in-browser via the Web Audio API where possible.
- Candle interaction works by tapping the cake or using the button.
- The site includes reduced-motion support for visitors who prefer less animation.
- All interactions work with touch on phones as well as mouse on laptops/desktops.
