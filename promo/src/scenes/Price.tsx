/**
 * The price: colleagues join one by one, a per-person price climbs with each of them, and
 * Floppy's stays where it was, because a team pays for the storage (ARCHITECTURE, Costs).
 */
import { spring, useCurrentFrame, useVideoConfig } from "@motiojs/motio";
import { COPY, ramp, type TeaserProps, useCalm, useLayout } from "../brand/brand";
import { Headline, PersonIcon, Readout } from "../ui/ui";

export const PRICE_FRAMES = 132;

const TEAM = 10;
/** Frame at which each person joins: three to start, then one every nine frames. */
const joins = (k: number) => (k < 3 ? 10 + k * 4 : 44 + (k - 3) * 9);
/** Floppy's bar: 3 TB of storage and a small server, against ten per-person prices. */
const OURS = 0.16;

/** The bars of the two ways to pay, with the team growing above them. */
export const Price = ({ lang }: TeaserProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { tall, width, margin } = useLayout();
  const c = COPY[lang];
  const pops = Array.from({ length: TEAM }, (_, k) => spring({ frame, fps, delay: joins(k), config: { damping: 14, stiffness: 170, mass: 0.7 } }));
  const people = pops.filter((_, k) => frame >= joins(k)).length;
  const perPerson = pops.reduce((sum, p) => sum + Math.min(p, 1), 0) / TEAM;
  const ours = useCalm(20, 24) * OURS;
  const rows = useCalm(8);

  const person = tall ? { size: 150, gap: 22, perRow: 5, x: margin + (width - 2 * margin - 838) / 2, y: 520 } : { size: 104, gap: 20, perRow: 10, x: margin, y: 410 };
  const bar = tall ? { x: margin, w: width - 2 * margin, h: 104, ys: [1050, 1330] as const } : { x: 560, w: width - margin - 560, h: 112, ys: [630, 824] as const };
  const title = (text: string, sub: string, y: number) => (
    <div style={{ position: "absolute", left: margin, top: tall ? y - 78 : y + 18, fontSize: tall ? 40 : 40, fontWeight: 700, letterSpacing: "-0.02em", opacity: rows, display: tall ? "flex" : "block", gap: 20, alignItems: "baseline" }}>
      {text}
      <Readout size={24} style={{ display: "block", marginTop: 6 }}>{sub}</Readout>
    </div>
  );

  return (
    <div className="stage">
      <Headline lines={c.price} />
      {pops.map((p, k) => (
        <div
          className="person"
          key={k}
          style={{
            position: "absolute",
            left: person.x + (k % person.perRow) * (person.size + person.gap),
            top: person.y + Math.floor(k / person.perRow) * (person.size + person.gap),
            width: person.size,
            height: person.size,
            opacity: Math.min(p * 2, 1),
            scale: p,
          }}
        >
          <PersonIcon />
        </div>
      ))}
      {title(c.perPerson, c.people(people), bar.ys[0])}
      <div className="bar" style={{ left: bar.x, top: bar.ys[0], width: bar.w, height: bar.h, opacity: rows }}>
        <i style={{ width: bar.w * perPerson }} />
      </div>

      {title("Floppy", c.anyTeam, bar.ys[1])}
      <div className="bar us" style={{ left: bar.x, top: bar.ys[1], width: bar.w, height: bar.h, opacity: rows }}>
        <i style={{ width: bar.w * ours }} />
      </div>
      <Readout
        size={tall ? 34 : 36}
        style={{ position: "absolute", left: bar.x + bar.w * OURS + 30, top: bar.ys[1] + bar.h / 2 - (tall ? 20 : 22), color: "var(--ink)", opacity: ramp(frame, 40, 50) }}
      >
        {c.month}
      </Readout>
    </div>
  );
};
