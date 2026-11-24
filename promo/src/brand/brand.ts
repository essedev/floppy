/**
 * The teaser's shared pieces: the fonts, the frame's shape, the springs and every word on
 * screen in both languages. Colours are not here: they are the CSS variables of
 * design/tokens.css, imported once by src/index.ts, so the video uses the same values as the
 * app and the site.
 */
import { loadFont } from "@motiojs/fonts";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "@motiojs/motio";
import departureMono from "../../../site/public/fonts/departure-mono/DepartureMono-Regular.woff2?url";
import schibstedLatin from "../../../site/public/fonts/schibsted-grotesk/schibsted-grotesk-latin-wght-normal.woff2?url";
import schibstedLatinExt from "../../../site/public/fonts/schibsted-grotesk/schibsted-grotesk-latin-ext-wght-normal.woff2?url";

// The site's own font files (SIL OFL 1.1): loadFont() holds the render until each is ready,
// so no frame is captured with a fallback font.
loadFont({ family: "Schibsted Grotesk", url: schibstedLatin, weight: "400 900" });
loadFont({ family: "Schibsted Grotesk", url: schibstedLatinExt, weight: "400 900", unicodeRange: "U+0100-024F, U+20AC" });
loadFont({ family: "Departure Mono", url: departureMono });

/** Languages the teaser is rendered in: the site's two. */
export type Lang = "en" | "it";

/** Props of the teaser composition and of every scene. */
export interface TeaserProps {
  /** Language of every word on screen. */
  lang: Lang;
}

/** The frame's shape: scenes recompose for vertical video instead of being cropped. */
export const useLayout = () => {
  const { width, height } = useVideoConfig();
  const tall = height > width;
  return { tall, width, height, margin: tall ? 80 : 120 };
};

/** A calm spring (no bounce) from 0 to 1, starting `delay` frames into the scene. */
export const useCalm = (delay = 0, duration = 18) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame, fps, delay, durationInFrames: duration, config: { damping: 200 } });
};

/** A spring with a little overshoot, for things that pop into place. */
export const usePop = (delay = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame, fps, delay, config: { damping: 14, stiffness: 170, mass: 0.7 } });
};

/** Whether a LED that blinks for activity is lit at this frame: 1.1 s per cycle, as in the app. */
export const useBlink = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return Math.floor(frame / ((1.1 * fps) / 2)) % 2 === 0;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Linear progress from 0 to 1 between two frames, clamped. */
export const ramp = (frame: number, from: number, to: number) => interpolate(frame, [from, to], [0, 1], clamp);

/** Eased progress from 0 to 1 between two frames: slow out of rest and into it. */
export const glide = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, to], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.2, 1) });

/** A value between `a` and `b` at progress `t`. */
export const mix = (t: number, a: number, b: number) => a + (b - a) * t;

/** A number with one decimal in the language's format. */
export const decimal = (n: number, lang: Lang) =>
  n.toLocaleString(lang === "it" ? "it-IT" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** A caption: its lines on the wide frame, and on the tall one when they must break elsewhere. */
export interface Lines {
  wide: readonly string[];
  tall?: readonly string[];
}

/**
 * Every word on screen. Captions say what the person gets; numbers are measured ones
 * (ARCHITECTURE, Measured performance) or plain arithmetic on the example's 3 TB and 512 GB.
 * The faceplate's states are the app's in Italian (app/src/i18n/it.ts); the app itself is
 * Italian only, so the English ones are the site's "Connected" and a plain word for the
 * app's "In arrivo".
 */
export const COPY = {
  en: {
    shares: { wide: ["Your team shares", "3 TB of video."] },
    mac: { wide: ["Your Mac has 512 GB."], tall: ["Your Mac has", "512 GB."] },
    keeps: { wide: ["Floppy keeps on your Mac", "only what you open."], tall: ["Floppy keeps", "on your Mac only", "what you open."] },
    finder: { wide: ["A disk in the Finder,", "the same on every Mac."], tall: ["A disk in the", "Finder, the same", "on every Mac."] },
    price: { wide: ["Pay for the storage,", "not for the people."], tall: ["Pay for the", "storage, not for", "the people."] },
    yours: { wide: ["Your files stay", "in your own cloud."] },
    open: "Open source.",
    tagline: { wide: ["A shared disk for big files,", "right in the Finder."], tall: ["A shared disk", "for big files, right", "in the Finder."] },
    teamVideo: "THE TEAM'S VIDEO",
    yourMac: "YOUR MAC · 512 GB",
    full: "FULL",
    noFit: (tb: string) => `${tb} TB DO NOT FIT`,
    cloud: "IN THE TEAM'S CLOUD · 3 TB",
    onMac: "ON YOUR MAC",
    face: { connected: "CONNECTED", activity: "ARRIVING" },
    macOf: (name: string) => `${name.toUpperCase()}'S MAC`,
    later: (name: string) => `LATER, ON ${name.toUpperCase()}'S MAC`,
    finderUi: { favorites: "Favorites", desktop: "Desktop", downloads: "Downloads", locations: "Locations", name: "Name", size: "Size" },
    perPerson: "Priced per person",
    people: (n: number) => `${n} PEOPLE`,
    anyTeam: "3 TB, ANY TEAM SIZE",
    month: "ABOUT €40-55 A MONTH",
  },
  it: {
    shares: { wide: ["Il tuo team condivide", "3 TB di video."], tall: ["Il tuo team", "condivide 3 TB", "di video."] },
    mac: { wide: ["Il tuo Mac ha 512 GB."], tall: ["Il tuo Mac", "ha 512 GB."] },
    keeps: { wide: ["Floppy tiene sul Mac", "solo quello che apri."], tall: ["Floppy tiene", "sul Mac solo", "quello che apri."] },
    finder: { wide: ["Un disco nel Finder,", "uguale su ogni Mac."], tall: ["Un disco nel", "Finder, uguale", "su ogni Mac."] },
    price: { wide: ["Paghi lo spazio,", "non le persone."] },
    yours: { wide: ["I file restano", "nel tuo cloud."] },
    open: "Open source.",
    tagline: { wide: ["Un disco condiviso per file grandi,", "direttamente nel Finder."], tall: ["Un disco condiviso", "per file grandi,", "direttamente", "nel Finder."] },
    teamVideo: "I VIDEO DEL TEAM",
    yourMac: "IL TUO MAC · 512 GB",
    full: "PIENO",
    noFit: (tb: string) => `${tb} TB NON CI STANNO`,
    cloud: "NEL CLOUD DEL TEAM · 3 TB",
    onMac: "SUL TUO MAC",
    face: { connected: "COLLEGATO", activity: "IN CORSO" },
    macOf: (name: string) => `MAC DI ${name.toUpperCase()}`,
    later: (name: string) => `DOPO, SUL MAC DI ${name.toUpperCase()}`,
    finderUi: { favorites: "Preferiti", desktop: "Scrivania", downloads: "Download", locations: "Posizioni", name: "Nome", size: "Dimensione" },
    perPerson: "Prezzo a persona",
    people: (n: number) => `${n} PERSONE`,
    anyTeam: "3 TB, QUALSIASI GRUPPO",
    month: "CIRCA 40-55 € AL MESE",
  },
} as const;

/** The example the teaser plays: two colleagues, one project, its clips (the app's mock names). */
export const STORY = {
  from: "Giulia",
  to: "Marco",
  project: "Showreel 2026",
  /** Clips of the project, with their size in GB. */
  clips: [
    { name: "C0265.MP4", gb: 5.3 },
    { name: "C0266.MP4", gb: 9.0 },
    { name: "C0268.MP4", gb: 6.1 },
    { name: "C0270.MP4", gb: 7.4 },
    { name: "Drone 01.MP4", gb: 3.8 },
    { name: "Showreel 2026 v4.mp4", gb: 1.2 },
  ],
  /** The clip Giulia copies in the Finder scene, and the row it takes in a list sorted by name. */
  added: { name: "C0272.MP4", gb: 8.8, row: 4 },
  /** What opening two projects leaves on the Mac, in GB, of the 100 GB kept for copies. */
  opened: [31.4, 12.6],
  /** Seconds for a colleague's file to show in an open Finder window (DECISIONS #28). */
  seconds: 0.6,
} as const;

/** The install command of the landing page, through the tap (DECISIONS #10). */
export const INSTALL = "brew install --cask essedev/floppy/floppy";
/** Where the teaser sends people. */
export const SITE = "floppy.esse.dev";
