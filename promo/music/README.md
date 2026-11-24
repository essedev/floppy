# Teaser music

The soundtrack of the teaser is being chosen by ear among three sketches, each committed to one musical premise and synthesised from scratch with `dsp.ts` (no samples): `sketches/sketch-a.ts` ("drive": the disk drive plays, stepper-motor riff, seek ticks, spindle drone, 5/4), `sketch-b.ts` ("dub": dub techno, chord stabs into a filtered delay, soft kick) and `sketch-c.ts` ("electro": early-eighties electro-funk on an 808-style kit). They last as long as the teaser (`src/timeline.ts`), reach -16 LUFS, give the same bytes on every run, and accent only the moments of `MOMENTS`: the Mac full (the music stalls), Floppy (it opens), the drop on one Mac and its arrival on the other 0.6 s later (left, then right), the end card's LED.

```sh
node promo/music/sketches/sketch-a.ts   # writes sketches/sketch-a.wav (ignored by git), about a second
```

The chosen one becomes the teaser's music and this file its description.
