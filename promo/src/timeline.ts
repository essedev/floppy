/**
 * The teaser's clock in one place: how long each scene plays and at which frame the things
 * happen that the picture and the music must agree on. Plain numbers and no React, so the
 * music scripts (music/) read the same values as the scenes.
 */

/** Frames per second of every composition. */
export const FPS = 30;

/** Frames a cut takes; two scenes overlap for that long. */
export const CUT_FRAMES = 16;

/** The first act (scenes/Space.tsx), in frames from its start. */
export const SPACE = {
  frames: 326,
  /** The second caption takes over: the Mac's 512 GB. */
  mac: 72,
  /** The third caption takes over: Floppy. */
  floppy: 156,
  /** A project is opened in the cloud, counted from `floppy`. */
  opens: [50, 90],
  /** From an opening, frames until its copy reaches the slot. */
  lands: 28,
  /** From an opening, frames until the LED stops blinking. */
  done: 50,
} as const;

/** The Finder on two Macs (scenes/Together.tsx). */
export const TOGETHER = {
  frames: 156,
  /** The drag starts. */
  drag: 38,
  /** The clip is dropped on the first Mac. */
  drop: 66,
  /** Seconds until it shows on the second Mac (DECISIONS #28). */
  seconds: 0.6,
} as const;

/** The price (scenes/Price.tsx). */
export const PRICE = {
  frames: 132,
  /** People in the team at the end. */
  team: 10,
} as const;

/** Frame at which person `k` joins the team: three to start, then one every nine frames. */
export const joins = (k: number) => (k < 3 ? 10 + k * 4 : 44 + (k - 3) * 9);

/** Where the files stay, on the orange (scenes/Closing.tsx). */
export const YOURS = { frames: 72 } as const;

/** The end card (scenes/Closing.tsx). */
export const END = {
  frames: 126,
  /** The LED turns green. */
  led: 18,
  /** The install line is typed between these frames. */
  typing: [40, 74],
} as const;

/** The scenes in order, by the length each plays. */
export const SCENE_FRAMES = [SPACE.frames, TOGETHER.frames, PRICE.frames, YOURS.frames, END.frames] as const;

/** Frame of the teaser at which each scene starts. */
export const STARTS = SCENE_FRAMES.map((_, i) => SCENE_FRAMES.slice(0, i).reduce((sum, f) => sum + f - CUT_FRAMES, 0));

/** Length of the teaser in frames. */
export const TEASER_FRAMES = (STARTS[STARTS.length - 1] ?? 0) + END.frames;

const at = (scene: number, frame: number) => (STARTS[scene] ?? 0) + frame;

/**
 * The moments of the whole teaser, in frames from its start. A cut "covers" when the incoming
 * scene fills half the frame, 3.5 frames into the cut (the calm spring over 16 frames).
 */
export const MOMENTS = {
  /** The frame around what a Mac holds pops in: the problem. */
  full: at(0, SPACE.mac + 6),
  /** The faceplate is there: the answer. */
  floppy: at(0, SPACE.floppy + 44),
  /** A project's copy reaches the slot, once per opening. */
  lands: SPACE.opens.map((open) => at(0, SPACE.floppy + open + SPACE.lands)),
  /** The LED of the faceplate settles on green. */
  settled: at(0, SPACE.floppy + SPACE.opens[1] + SPACE.done),
  /** The clip is dropped on the first Mac, and shows on the second. */
  drop: at(1, TOGETHER.drop),
  arrive: at(1, TOGETHER.drop + Math.round(TOGETHER.seconds * FPS)),
  /** Each colleague joining, in the price scene. */
  joins: Array.from({ length: PRICE.team }, (_, k) => at(2, joins(k))),
  /** The end card's LED turns green. */
  led: at(4, END.led),
  /** The install line is typed, first to last character. */
  typing: [at(4, END.typing[0]), at(4, END.typing[1])],
  /** Each cut covering half the frame: into the Finder, the price, the orange, the end card. */
  cuts: STARTS.slice(1).map((start) => start + 3.5),
} as const;
