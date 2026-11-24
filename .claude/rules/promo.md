---
paths:
  - "promo/**"
---
# The teaser (promo/)

A Motio project (DECISIONS #35): `pnpm render` writes `out/` and copies the wide versions to `site/public/video/`; `pnpm dev` opens Motio's preview. Motio comes from `../../motio` through `link:` until it is on npm, so `promo/` is not part of `make check`; run `pnpm typecheck` here.

- **Never import the app's components.** The faceplate and the Finder window are rebuilt in `src/ui/` from `design/tokens.css` and `design/mark/`, with the faceplate's Italian states copied verbatim from `app/src/i18n/it.ts` into `COPY` (`src/brand/brand.ts`). When the app's faceplate changes, compare it with its browser view (`cd app && pnpm dev`, `?view=panel&scenario=...`) and update the copy here.
- **Time comes from the frame**: `useCurrentFrame`, `spring` and `interpolate` only; no CSS animations or transitions, no timers, no `Date.now()`. The LED's blink is `useBlink()`, 1.1 s per cycle like the app's.
- **Every number on screen is a measured one** (ARCHITECTURE, Measured performance) or arithmetic on the example's 3 TB and 512 GB, and the clips of the first act are to scale (72 clips for 3 TB, 12 for 512 GB); competitors are never named.
- **A scene that slides moves by whole pixels** (`whole()` in `src/Teaser.tsx`): a slide on a spring, at fractions of a pixel, came out different from one render to the next. After a change, `pnpm exec motio check determinism src/index.ts teaser-en --frames=0-` must say deterministic; `check flicker` reports moving type and the typed command, which are meant.
- **Both shapes, both languages**: a scene lays itself out for wide and tall (`useLayout`), and every caption lives in `COPY` in English and Italian. Check a change on frames of all four renders (`ffmpeg -i out/<id>.mp4 -vf "select=..."`), not on one.
