/**
 * The first act, one continuous shot: the team's video as a wall of clips, the part of it a
 * Mac can hold, then the wall lifted into the cloud and Floppy's faceplate taking in only the
 * projects that get opened. The clips are to scale: the wall is 3 TB, the framed part 512 GB.
 */
import { spring, useCurrentFrame, useVideoConfig } from "@motiojs/motio";
import { COPY, decimal, glide, mix, ramp, STORY, type TeaserProps, useBlink, useLayout } from "../brand/brand";
import { Headline, Lamp, Plate, Readout, timecode, tone } from "../ui/ui";

/** Frames at which the second and the third caption take over, and the act's length. */
const MAC = 72;
const FLOPPY = 156;
export const SPACE_FRAMES = 326;

/** Frames, from FLOPPY, at which each project is opened in the cloud. */
const OPENS = [50, 90] as const;

/** A rectangle on the stage. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A grid of clips: where it starts, its cell and its gap. */
interface Grid {
  x: number;
  y: number;
  cols: number;
  rows: number;
  w: number;
  h: number;
  gap: number;
  /** Whether clips are counted down the columns (true) or along the rows. */
  byColumn: boolean;
}

const cell = (g: Grid, i: number): Box => {
  const col = g.byColumn ? Math.floor(i / g.rows) : i % g.cols;
  const row = g.byColumn ? i % g.rows : Math.floor(i / g.cols);
  return { x: g.x + col * (g.w + g.gap), y: g.y + row * (g.h + g.gap), w: g.w, h: g.h };
};

const extent = (g: Grid): Box => ({
  x: g.x,
  y: g.y,
  w: g.cols * g.w + (g.cols - 1) * g.gap,
  h: g.rows * g.h + (g.rows - 1) * g.gap,
});

const between = (t: number, a: Box, b: Box): Box => ({ x: mix(t, a.x, b.x), y: mix(t, a.y, b.y), w: mix(t, a.w, b.w), h: mix(t, a.h, b.h) });

/** Everything the act places, for the wide and the tall frame. */
const useGeometry = () => {
  const { tall, width, margin } = useLayout();
  const inner = width - 2 * margin;
  if (tall) {
    const wall: Grid = { x: margin, y: 600, cols: 6, rows: 12, w: (inner - 50) / 6, h: ((inner - 50) / 6) * 0.5625, gap: 10, byColumn: false };
    const cloud: Grid = { x: margin, y: 630, cols: 9, rows: 8, w: (inner - 64) / 9, h: ((inner - 64) / 9) * 0.5625, gap: 8, byColumn: false };
    const scale = inner / 672;
    return {
      wall,
      cloud,
      // Twelve of the 72 clips: the first two rows, a sixth of the wall like 512 GB of 3 TB.
      held: 12,
      heldBox: { x: wall.x, y: wall.y, w: inner, h: 2 * wall.h + wall.gap },
      band: 1746,
      plate: { x: margin, y: 1300, scale },
      opened: [57, 69] as readonly number[],
      counter: 84,
    };
  }
  const wall: Grid = { x: margin, y: 392, cols: 12, rows: 6, w: (inner - 132) / 12, h: ((inner - 132) / 12) * 0.5625, gap: 12, byColumn: true };
  const cloud: Grid = { x: margin, y: 520, cols: 9, rows: 8, w: 84, h: 47.25, gap: 9, byColumn: false };
  const scale = 1.2;
  return {
    wall,
    cloud,
    // Twelve of the 72 clips again: the first two columns.
    held: 12,
    heldBox: { x: wall.x, y: wall.y, w: 2 * wall.w + wall.gap, h: extent(wall).h },
    band: 936,
    plate: { x: width - margin - 672 * scale, y: cloud.y + (extent(cloud).h - 224 * scale) / 2, scale },
    opened: [34, 50] as readonly number[],
    counter: 110,
  };
};

/** The act: three captions over one scene that keeps changing. */
export const Space = ({ lang }: TeaserProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { tall, width, margin } = useLayout();
  const g = useGeometry();
  const c = COPY[lang];
  const blink = useBlink();
  const count = g.wall.cols * g.wall.rows;
  const f3 = frame - FLOPPY;

  // The wall counts up to 3 TB as its clips land.
  const tb = 3 * glide(frame, 8, 56);
  const dim = ramp(frame, MAC + 14, MAC + 28) * (1 - ramp(frame, FLOPPY, FLOPPY + 10));
  const leave = 1 - ramp(frame, FLOPPY, FLOPPY + 8);

  // The frame around what the Mac holds, which then becomes the faceplate.
  const held = spring({ frame, fps, delay: MAC + 6, config: { damping: 14, stiffness: 170, mass: 0.7 } });
  const morph = glide(frame, FLOPPY + 6, FLOPPY + 40);
  const pad = 12;
  const from: Box = { x: g.heldBox.x - pad, y: g.heldBox.y - pad, w: g.heldBox.w + 2 * pad, h: g.heldBox.h + 2 * pad };
  const to: Box = { x: g.plate.x, y: g.plate.y, w: 672 * g.plate.scale, h: 224 * g.plate.scale };
  const box = between(morph, from, to);
  const shown = ramp(frame, FLOPPY + 26, FLOPPY + 44);

  // Opening a project: its clip lights up in the cloud and a copy travels into the slot.
  const gb = OPENS.reduce((sum, at, k) => sum + (STORY.opened[k] ?? 0) * glide(f3, at + 24, at + 46), 0);
  const busy = OPENS.some((at) => f3 >= at + 6 && f3 < at + 50);
  const slotY = g.plate.y + (68 + 6) * g.plate.scale;
  const slotX = g.plate.x + (48 + 6) * g.plate.scale;

  return (
    <div className="stage">
      <Headline lines={c.shares} until={MAC} />
      <Headline lines={c.mac} from={MAC + 6} until={FLOPPY} />
      <Headline lines={c.keeps} from={FLOPPY + 6} />

      {Array.from({ length: count }, (_, i) => {
        const pop = spring({ frame, fps, delay: 8 + (i * 44) / count, config: { damping: 14, stiffness: 170, mass: 0.7 } });
        const flow = glide(frame, FLOPPY + 6 + i * 0.12, FLOPPY + 36 + i * 0.12);
        const at = between(flow, cell(g.wall, i), cell(g.cloud, i));
        const k = g.opened.indexOf(i);
        const lit = k < 0 ? 0 : ramp(f3, (OPENS[k] ?? 0) - 2, (OPENS[k] ?? 0) + 4);
        return (
          <div
            className="tile"
            key={i}
            style={{
              left: at.x,
              top: at.y,
              width: at.w,
              height: at.h,
              background: lit > 0 ? `color-mix(in srgb, var(--plate-fill) ${lit * 100}%, ${tone(i)})` : tone(i),
              outline: lit > 0 ? `${3 * lit}px solid var(--ink)` : undefined,
              outlineOffset: 3,
              opacity: Math.min(pop, 1) * (i < g.held ? 1 : mix(dim, 1, 0.14)),
              scale: mix(Math.min(pop, 1.08), 0.5, 1),
            }}
          >
            {flow < 1 ? <span style={{ opacity: 1 - flow }}>{timecode(i)}</span> : null}
          </div>
        );
      })}

      {OPENS.map((open, k) => {
        const t = glide(f3, open + 6, open + 28);
        if (t <= 0 || t >= 1) return null;
        const start = cell(g.cloud, g.opened[k] ?? 0);
        const landing = slotX + (gb / 100) * 412 * g.plate.scale;
        const end: Box = { x: landing, y: slotY, w: 30 * g.plate.scale, h: 12 * g.plate.scale };
        const at = between(t, start, end);
        return (
          <div
            className="tile"
            key={open}
            style={{
              left: at.x,
              top: at.y - Math.sin(Math.PI * t) * (tall ? 0 : 90),
              width: at.w,
              height: at.h,
              background: "var(--plate-fill)",
              boxShadow: "0 10px 24px -8px rgba(40, 30, 20, .5)",
              opacity: 1 - ramp(t, 0.86, 1),
            }}
          />
        );
      })}

      <div
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: mix(morph, 18, 24 * g.plate.scale),
          boxShadow: `0 0 0 4px rgba(29, 28, 26, ${(1 - shown) * Math.min(held, 1)})`,
          scale: mix(Math.min(held, 1.04), 1.06, 1),
          opacity: Math.min(held, 1),
        }}
      >
        <Plate
          fill={gb / 100}
          lead={busy}
          led={busy ? (blink ? "dl" : "off") : "ok"}
          used={`${decimal(gb, lang)} / 100 GB`}
          state={busy ? c.face.activity : c.face.connected}
          style={{ scale: g.plate.scale, opacity: shown, boxShadow: `0 0 0 2px var(--plate-edge), inset 0 0 0 3px rgba(255, 255, 255, .08), 0 ${50 * shown}px ${90 * shown}px -40px rgba(40, 30, 20, .7)` }}
        />
      </div>

      <div style={{ position: "absolute", left: margin, top: g.band, display: "flex", alignItems: "center", gap: 16, opacity: ramp(frame, MAC + 20, MAC + 28) * leave }}>
        <Lamp state="err" size={34} />
        <Readout size={tall ? 30 : 34}>
          {c.yourMac} · {c.full}
        </Readout>
      </div>

      <Readout
        size={tall ? 44 : 52}
        style={{
          position: "absolute",
          left: tall ? margin : g.heldBox.x + g.heldBox.w + 2 * pad,
          width: tall ? width - 2 * margin : width - margin - (g.heldBox.x + g.heldBox.w + 2 * pad),
          top: tall ? g.heldBox.y + g.heldBox.h + (extent(g.wall).h - g.heldBox.h) / 2 - 22 : g.wall.y + extent(g.wall).h / 2 - 30,
          textAlign: "center",
          opacity: ramp(frame, MAC + 34, MAC + 42) * leave,
        }}
      >
        <span style={{ padding: "12px 28px", borderRadius: 12, background: "var(--page)", color: "var(--ink)" }}>
          {c.noFit(decimal(2.5 * glide(frame, MAC + 34, MAC + 54), lang))}
        </span>
      </Readout>

      <div style={{ position: "absolute", right: margin, top: tall ? g.wall.y - g.counter - 44 : g.band - (g.counter - 34) / 2 - 8, textAlign: "right", opacity: ramp(frame, 6, 14) * (1 - ramp(frame, FLOPPY, FLOPPY + 10)) }}>
        <Readout size={tall ? 24 : 26} style={{ marginRight: 28, verticalAlign: "middle" }}>
          {c.teamVideo}
        </Readout>
        <Readout size={g.counter} style={{ color: "var(--ink)", letterSpacing: 0, verticalAlign: "middle" }}>
          {decimal(tb, lang)} TB
        </Readout>
      </div>

      <Readout size={tall ? 28 : 30} style={{ position: "absolute", left: g.cloud.x, top: g.cloud.y - 56, opacity: ramp(f3, 34, 44) }}>
        {c.cloud}
      </Readout>
      <Readout size={tall ? 28 : 30} style={{ position: "absolute", left: g.plate.x, top: g.plate.y - 56, opacity: ramp(f3, 40, 50) }}>
        {c.onMac}
      </Readout>
    </div>
  );
};
