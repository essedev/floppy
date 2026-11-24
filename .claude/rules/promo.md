---
paths:
  - "promo/**"
---
# The teaser (promo/)

A Motio project (DECISIONS #35): `pnpm render` writes `out/` and copies the wide versions to `site/public/video/`; `pnpm dev` opens Motio's preview. Motio comes from `../../motio` through `link:` until it is on npm, so `promo/` is not part of `make check`; run `pnpm typecheck` here.

- **Never import the app's components.** The panel and the faceplate are rebuilt in `src/ui/` from `design/tokens.css` and `design/mark/`, with the app's strings copied verbatim from `app/src/i18n/it.ts` into `APP` (`src/brand/brand.ts`). When the app's panel changes, compare it with its browser view (`cd app && pnpm dev`, `?view=panel&scenario=...`) and update the copy here.
- **Time comes from the frame**: `useCurrentFrame`, `spring` and `interpolate` only; no CSS animations or transitions, no timers, no `Date.now()`. The LED's blink is `useBlink()`, 1.1 s per cycle like the app's.
- **Every number on screen is a measured one** (ARCHITECTURE, Measured performance), the same the site uses; competitors are never named.
- **Both shapes, both languages**: a scene lays itself out for wide and tall (`useLayout`), and every caption lives in `COPY` in English and Italian. Check a change on frames of all four renders (`ffmpeg -i out/<id>.mp4 -vf "select=..."`), not on one.
