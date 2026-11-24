/**
 * The six scenes of the teaser, variant C of concept I: the problem, Floppy, the price, the
 * three facts, the end card. Each scene reads only the frame and its props; positions come in
 * two sets, wide (1920 x 1080) and tall (1080 x 1920).
 */
import type { CSSProperties } from "react";
import { Easing, interpolate, useCurrentFrame } from "@motiojs/motio";
import { APP, COPY, decimal, INSTALL, type Lang, SITE, useBlink, useCalm, useLayout } from "../brand/brand";
import { Caption, Panel, Plate } from "../ui/ui";

/** Props every scene takes. */
export interface SceneProps {
  lang: Lang;
}

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = { ...clamp, easing: Easing.bezier(0.25, 0.1, 0.25, 1) } as const;

/** The caption at the top left, the place most scenes use. */
const useTopCaption = (): CSSProperties => {
  const { tall } = useLayout();
  return tall ? { left: 90, top: 150, fontSize: 76 } : { left: 120, top: 110, fontSize: 76 };
};

/** A caption centred on the frame, `dy` pixels below the middle. */
const centred = (size: number, top: number): CSSProperties => ({ left: 0, width: "100%", top, textAlign: "center", fontSize: size });

/** 1. The team's video, counted up to 3 TB. */
export const Intro = ({ lang }: SceneProps) => {
  const frame = useCurrentFrame();
  const { tall, height } = useLayout();
  const tb = interpolate(frame, [12, 66], [0, 3], ease);
  const counter = useCalm(8);
  return (
    <div className="stage">
      <Caption lines={COPY[lang].intro} style={centred(tall ? 84 : 92, height / 2 - (tall ? 150 : 130))} />
      <div
        style={{
          ...centred(0, height / 2 + (tall ? 170 : 130)),
          position: "absolute",
          font: `${tall ? 52 : 46}px var(--f-ro)`,
          color: "var(--ink-2)",
          opacity: counter,
        }}
      >
        {decimal(tb, lang)} TB
      </div>
    </div>
  );
};

/** Width of the Mac's 512 GB on the stage; the team's 3 TB is six of them and leaves the frame. */
const useUnit = () => (useLayout().tall ? 380 : 600);

/** A labelled storage bar: the track is the Mac's space, the fill what is in it. */
const Store = ({ label, sub, track, fill, top, dim = 1, color }: { label: string; sub: string; track: number | null; fill: number; top: number; dim?: number; color?: string }) => {
  const { tall } = useLayout();
  return (
    <div className="store" style={{ top, left: tall ? 90 : 120, opacity: dim, ...(tall ? { gridTemplateColumns: "1fr" } : {}) }}>
      <div>
        {label}
        <small>{sub}</small>
      </div>
      <div className="lane">
        {track === null ? null : <div className="track" style={{ width: track }} />}
        <div className="fill" style={{ width: fill, ...(color ? { background: color } : {}) }} />
      </div>
    </div>
  );
};

/** Rows of the two storage scenes, wide and tall. */
const useRows = () => (useLayout().tall ? { mac: 760, team: 1060 } : { mac: 470, team: 680 });

/** 2. The Mac's 512 GB, and the team's 3 TB that do not fit in it. */
export const Fit = ({ lang }: SceneProps) => {
  const frame = useCurrentFrame();
  const c = COPY[lang];
  const unit = useUnit();
  const rows = useRows();
  const mac = useCalm(6);
  const team = useCalm(16);
  const grow = interpolate(frame, [22, 80], [0, 6], ease);
  return (
    <div className="stage">
      <Caption lines={c.fit} style={useTopCaption()} />
      <Store label={c.mac} sub="512 GB" track={unit} fill={0} top={rows.mac} dim={mac} />
      <Store label={c.team} sub="3 TB" track={null} fill={grow * unit} top={rows.team} dim={team} />
    </div>
  );
};

/** 3. The 3 TB stay in the team's cloud; the project you open drops into the Mac. */
export const Keeps = ({ lang }: SceneProps) => {
  const frame = useCurrentFrame();
  const { tall } = useLayout();
  const c = COPY[lang];
  const unit = useUnit();
  const rows = useRows();
  // Showreel 2026 is 31.4 GB of the Mac's 512: a small block, drawn a little wider to be seen.
  const chunk = Math.max(unit * (31.4 / 512), 40);
  const drop = interpolate(frame, [26, 62], [0, 1], ease);
  const settled = interpolate(frame, [62, 70], [0, 1], clamp);
  const x = (tall ? 90 : 120) + (tall ? 0 : 360);
  // Where the lane sits in its row: under the label when tall, centred beside it when wide.
  const laneTop = tall ? 92 : 7;
  return (
    <div className="stage">
      <Caption lines={c.keeps} style={useTopCaption()} />
      <Store label={c.mac} sub={settled > 0.5 ? `31,4 GB · ${c.project}` : "512 GB"} track={unit} fill={settled * chunk} top={rows.mac} color="var(--brand)" />
      <Store label={c.cloud} sub="3 TB" track={null} fill={6 * unit} top={rows.team} dim={interpolate(drop, [0, 1], [1, 0.6])} />
      {settled < 1 ? (
        <div
          className="chunk"
          style={{
            left: x,
            width: chunk,
            top: interpolate(drop, [0, 1], [rows.team, rows.mac]) + laneTop,
            opacity: interpolate(frame, [20, 28], [0, 1], clamp),
          }}
        />
      ) : null}
    </div>
  );
};

/** 4. The product: the panel opens under the menu bar while a project comes in. */
export const InFinder = ({ lang }: SceneProps) => {
  const frame = useCurrentFrame();
  const { tall } = useLayout();
  const lit = useBlink();
  const enter = useCalm(6, 20);
  const done = interpolate(frame, [20, 100], [4.1, 5.4], clamp);
  const at = tall ? { x: 176, y: 620, scale: 1.4 } : { x: 1130, y: 90, scale: 1.35 };
  return (
    <div className="stage">
      <Caption lines={COPY[lang].finder} style={useTopCaption()} />
      <Panel
        {...at}
        enter={enter}
        plate={{ fill: done / 8.8, led: lit ? "dl" : "off", used: `${decimal(done, "it")} / 8,8 GB`, state: APP.activity }}
        rows={[
          { name: "Showreel 2026", sub: APP.part("4,2 GB", "31,4 GB"), live: { label: APP.arriving, lit } },
          { name: "Pastificio Moretti - Spot Natale", sub: APP.none("12,6 GB") },
        ]}
      />
    </div>
  );
};

/** 4. The price: per seat it grows with the people, Floppy's stays where it is. */
export const Price = ({ lang }: SceneProps) => {
  const frame = useCurrentFrame();
  const { tall } = useLayout();
  const c = COPY[lang];
  const people = Math.round(interpolate(frame, [30, 96], [3, 10], ease));
  const seat = interpolate(frame, [30, 96], [0.3, 1], ease);
  const rows = [useCalm(12), useCalm(18)];
  const us = interpolate(frame, [18, 40], [0, 0.18], ease);
  const row = (enter: number, label: string, sub: string, width: number, mine: boolean, note = "") => (
    <div className="b" style={{ opacity: enter, transform: `translateY(${interpolate(enter, [0, 1], [20, 0])}px)` }}>
      <div>
        {label}
        <small>{sub}</small>
      </div>
      <div className={mine ? "t us" : "t"} style={{ "--w": `${width * 100}%` } as CSSProperties}>
        <i style={{ width: `${width * 100}%` }} />
        {note ? <em>{note}</em> : null}
      </div>
    </div>
  );
  return (
    <div className="stage">
      <Caption lines={c.price} style={useTopCaption()} />
      <div className="bars" style={tall ? { left: 90, top: 820, width: 900 } : { left: 120, top: 500, width: 1680 }}>
        {row(rows[0] ?? 1, c.perSeat, c.people(people), seat, false)}
        {row(rows[1] ?? 1, "Floppy", c.anyTeam, us, true, c.month)}
      </div>
    </div>
  );
};

/** 5. The three facts, one after the other. */
export const Points = ({ lang }: SceneProps) => {
  const { tall, height } = useLayout();
  return (
    <div className="stage">
      <Caption lines={COPY[lang].points} style={centred(tall ? 84 : 88, height / 2 - (tall ? 150 : 140))} stagger={14} delay={4} />
    </div>
  );
};

/** 6. The end card: the faceplate lights up, then the tagline, the install line and the site. */
export const EndCard = ({ lang }: SceneProps) => {
  const frame = useCurrentFrame();
  const { tall, width } = useLayout();
  const plate = useCalm(0, 22);
  const text = useCalm(16);
  const cmd = useCalm(24);
  const scale = tall ? 1.25 : 1.1;
  const top = tall ? 560 : 190;
  const fade = (p: number): CSSProperties => ({ opacity: p, transform: `translateY(${interpolate(p, [0, 1], [18, 0])}px)` });
  return (
    <div className="stage">
      <Plate
        fill={0.48}
        led={frame >= 14 ? "ok" : "off"}
        used="48,2 / 100 GB"
        state={frame >= 14 ? APP.connected : ""}
        style={{
          left: (width - 672 * scale) / 2,
          top,
          opacity: plate,
          transform: `scale(${scale * interpolate(plate, [0, 1], [0.94, 1])})`,
        }}
      />
      <div className="cap" style={{ ...centred(tall ? 64 : 58, tall ? 960 : 520), ...fade(text) }}>
        {COPY[lang].tagline}
      </div>
      <div className="cmd" style={{ left: "50%", top: tall ? 1180 : 680, translate: "-50% 0", fontSize: tall ? 28 : 32, ...fade(cmd) }}>
        {INSTALL}
      </div>
      <div className="url" style={{ left: 0, width: "100%", textAlign: "center", top: tall ? 1340 : 830, ...fade(cmd) }}>
        {SITE}
      </div>
    </div>
  );
};
