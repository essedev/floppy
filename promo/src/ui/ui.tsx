/**
 * The surfaces the teaser rebuilds from the app (DECISIONS #35): the faceplate, the panel and
 * the captions. Every prop is a value at the current frame; nothing here keeps time itself.
 */
import type { CSSProperties, ReactNode } from "react";
import { interpolate } from "@motiojs/motio";
import { APP, useCalm } from "../brand/brand";

/** Lucide outlines, the app's icon set. */
const Folder = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </svg>
);
const External = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

/** State of the faceplate's LED. */
export type Led = "ok" | "dl" | "off";

/** Props of the faceplate. */
export interface PlateProps {
  /** Share of the slot filled, 0 to 1. */
  fill: number;
  /** The LED's colour at this frame (a blink is "off" every other half cycle). */
  led: Led;
  /** Readout of the space, as the app prints it. */
  used: string;
  /** Readout of the state, one of the app's words. */
  state: string;
  /** Position and scale, for the standalone faceplate. */
  style?: CSSProperties;
}

/** The Grafite faceplate (design/mark/faceplate.svg) with live readouts. */
export const Plate = ({ fill, led, used, state, style }: PlateProps) => (
  <div className="plate" style={style}>
    <div className="slot">
      <div className="fill" style={{ width: `calc(${fill} * (100% - 12px))` }} />
    </div>
    <div className="lens">
      <i data-led={led} />
    </div>
    <div className="word">floppy</div>
    <div className="used">{used}</div>
    <div className="state">{state}</div>
  </div>
);

/** A project row of the panel. */
export interface Row {
  name: string;
  /** The row's second line, from the app's strings. */
  sub: string;
  /** A colleague's file arriving: the LED is lit when `lit`. */
  live?: { label: string; lit: boolean };
}

/** Props of the panel. */
export interface PanelProps {
  plate: Omit<PlateProps, "style">;
  rows: Row[];
  /** Left and top on the stage, and scale. */
  x: number;
  y: number;
  scale: number;
  /** Entrance, 0 to 1: rises and fades in like the popover under the menu bar. */
  enter: number;
}

/** The menu bar app's panel, simplified to one state (concept I). */
export const Panel = ({ plate, rows, x, y, scale, enter }: PanelProps) => (
  <div
    className="panel"
    style={{
      left: x,
      top: y,
      opacity: enter,
      transform: `translateY(${interpolate(enter, [0, 1], [-28, 0])}px) scale(${scale})`,
    }}
  >
    <Plate {...plate} />
    <h3>{APP.title}</h3>
    <p className="body">{APP.body}</p>
    <div className="btn">
      <External /> {APP.open}
    </div>
    <div className="list">
      <header>
        <span>{APP.projects}</span>
        <span>{rows.length}</span>
      </header>
      {rows.map((r) => (
        <div className="row" key={r.name}>
          <Folder />
          <div>
            <b>{r.name}</b>
            <span>{r.sub}</span>
          </div>
          {r.live ? (
            <div className="live">
              <i className="led" data-state={r.live.lit ? "dl" : undefined} />
              {r.live.label}
            </div>
          ) : (
            <div />
          )}
        </div>
      ))}
    </div>
  </div>
);

/** Props of a caption. */
export interface CaptionProps {
  lines: readonly string[];
  style: CSSProperties;
  /** Frames between one line's entrance and the next. */
  stagger?: number;
  /** Frame of the first line's entrance. */
  delay?: number;
}

/** A caption whose lines rise and fade in one after the other, on the calm spring. */
export const Caption = ({ lines, style, stagger = 5, delay = 0 }: CaptionProps) => (
  <div className="cap" style={style}>
    {lines.map((line, i) => (
      <Line key={line} delay={delay + i * stagger}>
        {line}
      </Line>
    ))}
  </div>
);

const Line = ({ delay, children }: { delay: number; children: ReactNode }) => {
  const p = useCalm(delay);
  return <div style={{ opacity: p, transform: `translateY(${interpolate(p, [0, 1], [26, 0])}px)` }}>{children}</div>;
};
