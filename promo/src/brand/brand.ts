/**
 * The teaser's shared pieces: the fonts, the frame's shape, the springs and the copy in both
 * languages. Colours are not here: they are the CSS variables of design/tokens.css, imported
 * once by src/index.ts, so the video uses the same values as the app and the site.
 */
import { loadFont } from "@motiojs/fonts";
import { spring, useCurrentFrame, useVideoConfig } from "@motiojs/motio";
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

/** Props of the teaser composition. */
export interface TeaserProps {
  /** Language of the captions; the app's own UI is Italian in both. */
  lang: Lang;
}

/** The frame's shape: scenes recompose for vertical video instead of being cropped. */
export const useLayout = () => {
  const { width, height } = useVideoConfig();
  return { tall: height > width, width, height };
};

/** A calm spring (no bounce) from 0 to 1, starting `delay` frames into the scene. */
export const useCalm = (delay = 0, duration = 18) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame, fps, delay, durationInFrames: duration, config: { damping: 200 } });
};

/** Whether a LED that blinks for activity is lit at this frame: 1.1 s per cycle, as in the app. */
export const useBlink = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return Math.floor(frame / ((1.1 * fps) / 2)) % 2 === 0;
};

/** A decimal in the language's format, with one digit after the separator. */
export const decimal = (n: number, lang: Lang) =>
  n.toLocaleString(lang === "it" ? "it-IT" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** The captions, in both languages. Numbers are measured (ARCHITECTURE, Measured performance). */
export const COPY = {
  en: {
    intro: ["Your team shares", "3 TB of video."],
    problem: ["Sync fills every Mac.", "A network drive stalls."],
    sync: { title: "Sync", body: "Every Mac downloads everything before opening.", ro: "MAC FULL" },
    network: { title: "Network drive", body: "Every jump in the timeline waits for the server.", ro: "WAITING" },
    streams: ["Floppy streams", "what you open."],
    price: ["Pay for the storage,", "not for the people."],
    perSeat: "Per seat",
    people: (n: number) => `${n} people`,
    anyTeam: "any team, 3 TB",
    month: "about €40-55 a month",
    points: ["Your own bucket.", "No admin rights.", "Open source."],
    tagline: "Your bucket. No per-seat price. Open source.",
  },
  it: {
    intro: ["Il tuo team condivide", "3 TB di video."],
    problem: ["La sincronizzazione riempie ogni Mac.", "Un disco di rete si blocca."],
    sync: { title: "Sincronizzazione", body: "Ogni Mac scarica tutto prima di aprire.", ro: "MAC PIENO" },
    network: { title: "Disco di rete", body: "Ogni salto nella timeline aspetta il server.", ro: "IN ATTESA" },
    streams: ["Floppy scarica", "solo quello che apri."],
    price: ["Paghi lo spazio,", "non le persone."],
    perSeat: "A persona",
    people: (n: number) => `${n} persone`,
    anyTeam: "qualsiasi gruppo, 3 TB",
    month: "circa 40-55 € al mese",
    points: ["Il tuo bucket.", "Senza diritti di amministratore.", "Open source."],
    tagline: "Il tuo bucket. Nessun prezzo a persona. Open source.",
  },
} as const;

/** The app's own strings, verbatim from app/src/i18n/it.ts (the app is Italian only). */
export const APP = {
  connected: "COLLEGATO",
  activity: "IN CORSO",
  title: "Floppy è collegato",
  body: "I progetti sono nel Finder, sotto Floppy.",
  open: "Apri nel Finder",
  projects: "Progetti",
  arriving: "In arrivo",
  part: (cached: string, size: string) => `${cached} di ${size} su questo Mac`,
  none: (size: string) => `Non ancora su questo Mac · ${size}`,
} as const;

/** The install command of the landing page, through the tap (DECISIONS #10). */
export const INSTALL = "brew install --cask essedev/floppy/floppy";
/** Where the teaser sends people. */
export const SITE = "floppy.esse.dev";
