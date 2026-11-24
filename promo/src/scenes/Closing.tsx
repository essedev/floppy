/**
 * The last two beats: where the files stay, on the brand's orange, then the end card, drawn
 * as the faceplate itself at the size of the frame: slot, LED, wordmark, and the install line
 * recessed in it like on the site.
 */
import { useCurrentFrame } from "@motiojs/motio";
import { COPY, glide, INSTALL, ramp, SITE, type TeaserProps, useBlink, useCalm, useLayout } from "../brand/brand";
import { Headline, Readout } from "../ui/ui";

export const YOURS_FRAMES = 72;
export const END_FRAMES = 126;

/** Your files, your cloud, open source: three lines on the LED's orange. */
export const Yours = ({ lang }: TeaserProps) => {
  const { tall, height } = useLayout();
  const c = COPY[lang];
  const size = { wide: 150, tall: 104 };
  const step = (tall ? size.tall : size.wide) * 1.02;
  const top = (height - 3 * step) / 2;
  return (
    <div className="stage brand">
      <Headline lines={c.yours} size={size} style={{ top }} />
      <Headline lines={{ wide: [c.open] }} size={size} from={16} style={{ top: top + 2 * step }} />
    </div>
  );
};

/** The end card: the frame is the faceplate. */
export const End = ({ lang }: TeaserProps) => {
  const frame = useCurrentFrame();
  const { tall, width, height, margin } = useLayout();
  const c = COPY[lang];
  const blink = useBlink();
  const on = frame >= 18;
  const fill = 0.482 * glide(frame, 10, 44);
  const slot = tall ? { w: 640, h: 48, y: 230 } : { w: 1180, h: 52, y: 150 };
  const lens = tall ? 132 : 148;
  const typed = Math.round(INSTALL.length * ramp(frame, 40, 74));
  const cmd = useCalm(30);
  const foot = useCalm(36);
  const font = tall ? 30 : 38;

  return (
    <div className="stage plate-ground" style={{ boxShadow: "inset 0 0 0 6px rgba(255, 255, 255, .06)" }}>
      <div style={{ position: "absolute", left: margin, top: slot.y, width: slot.w, height: slot.h, borderRadius: slot.h / 2, background: "var(--plate-slot)", boxShadow: "inset 0 3px 5px rgba(0, 0, 0, .6)" }}>
        {fill > 0 ? <div style={{ position: "absolute", left: 12, top: 12, height: slot.h - 24, width: Math.max((slot.w - 24) * fill, slot.h - 24), borderRadius: (slot.h - 24) / 2, background: "var(--plate-fill)" }} /> : null}
      </div>
      <div style={{ position: "absolute", right: margin, top: slot.y + slot.h / 2 - lens / 2, width: lens, height: lens, borderRadius: "50%", background: "#0b0b0a", boxShadow: "inset 0 4px 6px rgba(0, 0, 0, .6)", display: "grid", placeItems: "center" }}>
        <i
          style={{
            width: lens * 0.54,
            height: lens * 0.54,
            borderRadius: "50%",
            background: on ? "var(--led-ok-plate)" : "var(--led-off-plate)",
            boxShadow: on ? "inset 0 4px 4px rgba(255, 255, 255, .5), 0 0 46px rgba(63, 220, 108, .45)" : "inset 0 4px 4px rgba(255, 255, 255, .2)",
          }}
        />
      </div>
      <Readout size={tall ? 26 : 30} style={{ position: "absolute", right: margin + lens / 2, top: slot.y + slot.h / 2 + lens / 2 + 22, translate: "50% 0", color: "#c9c5bb", letterSpacing: ".06em", opacity: on ? 1 : 0 }}>
        {c.face.connected}
      </Readout>

      <Headline lines={c.tagline} from={8} size={{ wide: 92, tall: 82 }} style={{ top: tall ? 600 : 356 }} />

      <div className="cmd" style={{ left: margin, top: tall ? 600 + (c.tagline.tall ?? c.tagline.wide).length * 84 + 80 : 660, height: font * 2.6, padding: `0 ${font}px`, fontSize: font, opacity: cmd, translate: `0 ${(1 - cmd) * 20}px` }}>
        {INSTALL.slice(0, typed)}
        {typed < INSTALL.length || blink ? <u /> : <u style={{ opacity: 0 }} />}
      </div>

      <div style={{ position: "absolute", left: margin, bottom: tall ? 150 : 84, font: `800 ${tall ? 92 : 104}px var(--f-ui)`, letterSpacing: "-0.03em", lineHeight: 1, color: "#8a857c", opacity: foot }}>floppy</div>
      <Readout size={tall ? 36 : 44} style={{ position: "absolute", right: margin, bottom: tall ? 168 : 104, color: "#efece5", opacity: foot }}>
        {SITE}
      </Readout>
      {/* The frame's own edge, as the faceplate has one. */}
      <div style={{ position: "absolute", inset: 0, width, height, boxShadow: "inset 0 0 0 2px var(--plate-edge)" }} />
    </div>
  );
};
