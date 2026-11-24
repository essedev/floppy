/**
 * The surfaces the teaser rebuilds from the product (DECISIONS #35): headlines, readouts, the
 * LED, the faceplate and a Finder window. Every prop is a value at the current frame; nothing
 * here keeps time itself.
 */
import type { CSSProperties, ReactNode } from "react";
import { random, spring, useCurrentFrame, useVideoConfig } from "@motiojs/motio";
import { type Lines, ramp, useLayout } from "../brand/brand";

/** Props of a headline. */
export interface HeadlineProps {
  lines: Lines;
  /** Frame at which the first line starts to rise. */
  from?: number;
  /** Frame at which the headline starts to leave, if it does before the scene ends. */
  until?: number;
  /** Font size on the wide and on the tall frame, when not the default. */
  size?: { wide: number; tall: number };
  style?: CSSProperties;
}

/** The scene's caption, top left: lines rise from behind their baseline, and leave fading up. */
export const Headline = ({ lines, from = 0, until, size, style }: HeadlineProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { tall, margin } = useLayout();
  if (frame < from - 1 || (until !== undefined && frame > until + 10)) return null;
  const out = until === undefined ? 0 : ramp(frame, until, until + 8);
  const text = tall ? (lines.tall ?? lines.wide) : lines.wide;
  const fontSize = tall ? (size?.tall ?? 84) : (size?.wide ?? 108);
  return (
    <div
      className="headline"
      style={{ left: margin, top: tall ? 150 : 96, fontSize, opacity: 1 - out, translate: `0 ${-24 * out}px`, ...style }}
    >
      {text.map((line, i) => {
        const rise = spring({ frame, fps, delay: from + i * 4, durationInFrames: 22, config: { damping: 200 } });
        return (
          <span className="line" key={line}>
            <span style={{ translate: `0 ${(1 - rise) * 112}%` }}>{line}</span>
          </span>
        );
      })}
    </div>
  );
};

/** State of a LED: connected, activity, trouble; undefined is unlit. */
export type LedState = "ok" | "dl" | "err" | undefined;

/** The LED in its bezel, for light grounds. */
export const Lamp = ({ state, size }: { state: LedState; size: number }) => (
  <span className="lamp" style={{ "--d": `${size}px` } as CSSProperties}>
    <i data-state={state} />
  </span>
);

/** A readout: state text in Departure Mono, never coloured (the LED carries the colour). */
export const Readout = ({ children, size, style }: { children: ReactNode; size: number; style?: CSSProperties }) => (
  <span className="ro" style={{ fontSize: size, ...style }}>
    {children}
  </span>
);

/** Props of the faceplate. */
export interface PlateProps {
  /** Share of the slot filled, 0 to 1. */
  fill: number;
  /** The LED at this frame; a blink passes "off" every other half cycle. */
  led: "ok" | "dl" | "off";
  /** Whether the fill's leading block shows in the activity colour. */
  lead?: boolean;
  /** Readout of the space, as the app prints it. */
  used: string;
  /** Readout of the state, one of the app's words. */
  state: string;
  style?: CSSProperties;
}

/** The Grafite faceplate (design/mark/faceplate.svg) with live readouts, 672 x 224 at scale 1. */
export const Plate = ({ fill, led, lead, used, state, style }: PlateProps) => (
  <div className="plate" style={style}>
    <div className="slot">
      <div className="fill" style={{ width: Math.max(fill * 412, fill > 0 ? 12 : 0) }} />
      {lead && fill > 0 ? <div className="lead" style={{ left: 6 + Math.max(fill * 412, 12) - 12 }} /> : null}
    </div>
    <div className="lens">
      <i data-led={led} />
    </div>
    <div className="word">floppy</div>
    <div className="used">{used}</div>
    <div className="state">{state}</div>
  </div>
);

/** The four warm darks a clip's frame is drawn in: the slot's and the plate's own. */
const TONES = ["#2a2927", "#3a3835", "#55524c", "#706c64"] as const;

/** The tone of clip `i`, the same in every render. */
export const tone = (i: number): string => TONES[Math.floor(random(`clip-${i}`) * TONES.length)] ?? TONES[0];

/** The length of clip `i` as a camera prints it, between 0:08 and 3:27, the same in every render. */
export const timecode = (i: number): string => {
  const seconds = 8 + Math.floor(random(`length-${i}`) * 200);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

const icon = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Lucide outlines, the app's icon set. */
const Icon = {
  desktop: (
    <svg viewBox="0 0 24 24" {...icon}>
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" {...icon}>
      <path d="M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5" />
    </svg>
  ),
  drive: (
    <svg viewBox="0 0 24 24" {...icon}>
      <path d="M22 12H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z" />
      <path d="M6 16h.01M10 16h.01" />
    </svg>
  ),
};

/** A person, as Lucide draws one. */
export const PersonIcon = () => (
  <svg viewBox="0 0 24 24" {...icon} strokeWidth={2}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

/** A file of a Finder list. */
export interface FinderFile {
  name: string;
  size: string;
  /** Index of the clip, for its tone. */
  clip: number;
  /** How far the row has opened, 0 to 1; a row that is there from the start is 1. */
  open?: number;
  /** How strongly the row is marked as just arrived, 0 to 1. */
  fresh?: number;
}

/** Props of a Finder window. */
export interface FinderProps {
  x: number;
  y: number;
  width: number;
  height: number;
  /** The folder open in the window, inside the Floppy disk. */
  folder: string;
  files: FinderFile[];
  /** The Finder's own words, in the video's language. */
  ui: { favorites: string; desktop: string; downloads: string; locations: string; name: string; size: string };
  /** Entrance, 0 to 1: the window rises and fades in. */
  enter: number;
}

/** A Finder window on the Floppy disk: a rebuild in the brand's tones, not a screenshot. */
export const Finder = ({ x, y, width, height, folder, files, ui, enter }: FinderProps) => (
  <div className="finder" style={{ left: x, top: y, width, height, opacity: enter, translate: `0 ${(1 - enter) * 70}px` }}>
    <div className="dots">
      <i />
      <i />
      <i />
    </div>
    <aside>
      <h5>{ui.favorites}</h5>
      <div>
        {Icon.desktop} {ui.desktop}
      </div>
      <div>
        {Icon.download} {ui.downloads}
      </div>
      <h5>{ui.locations}</h5>
      <div className="sel">{Icon.drive} Floppy</div>
    </aside>
    <main>
      <div className="path">
        <span>Floppy</span> <span>›</span> {folder}
      </div>
      <div className="cols">
        <span>{ui.name}</span>
        <span>{ui.size}</span>
      </div>
      {files.map((f) => {
        const open = f.open ?? 1;
        const fresh = f.fresh ?? 0;
        return (
          <div
            className="file"
            key={f.name}
            style={{
              height: 58 * open,
              opacity: open,
              borderBottomWidth: open > 0 ? 1 : 0,
              background: `color-mix(in srgb, var(--brand) ${Math.round(fresh * 14)}%, transparent)`,
            }}
          >
            <b style={{ background: tone(f.clip) }} />
            <span>{f.name}</span>
            <em>{f.size}</em>
          </div>
        );
      })}
    </main>
  </div>
);

/** The pointer, with its tip at (x, y). */
export const Cursor = ({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) => (
  <svg viewBox="0 0 24 24" style={{ position: "absolute", left: x - 9, top: y - 5, width: 52, height: 52, opacity }}>
    <path d="M5 3l14 8-6.2 1.6L10 19z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);
