/**
 * The second act, the product itself: the same Floppy folder open in the Finder on two Macs.
 * A clip dropped on one shows up on the other 0.6 s later, played here in real time
 * (DECISIONS #28).
 */
import { useCurrentFrame, useVideoConfig } from "@motiojs/motio";
import { COPY, decimal, glide, mix, ramp, STORY, type TeaserProps, useBlink, useCalm, useLayout } from "../brand/brand";
import { Cursor, Finder, type FinderFile, Headline, Lamp, Readout, tone } from "../ui/ui";

export const TOGETHER_FRAMES = 156;

/** Frames at which the drag starts and the clip is dropped. */
const DRAG = 38;
const DROP = 66;

/** Index of the copied clip among the clips, for its tone. */
const NEW = 40;

/** Where a window at (x, y) puts the centre of the thumbnail of its list's row `n`. */
const rowAt = (x: number, y: number, n: number) => ({ x: x + 236 + 28 + 12 + 23, y: y + 118 + n * 58 + 29 });

/** Two Macs, one folder: the colleague's Finder follows on its own. */
export const Together = ({ lang }: TeaserProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { tall, width, margin } = useLayout();
  const c = COPY[lang];
  const blink = useBlink();
  const arrive = DROP + Math.round(STORY.seconds * fps);
  const size = tall ? { w: width - 2 * margin, h: 540 } : { w: 810, h: 560 };
  const left = tall ? { x: margin, y: 510 } : { x: margin, y: 440 };
  const right = tall ? { x: margin, y: 1130 } : { x: width - margin - size.w, y: 440 };
  const enter = [useCalm(4, 22), useCalm(10, 22)] as const;

  const files = (open: number, fresh: number): FinderFile[] => {
    const list: FinderFile[] = STORY.clips.map((clip, i) => ({ name: clip.name, size: `${decimal(clip.gb, lang)} GB`, clip: i }));
    list.splice(STORY.added.row, 0, { name: STORY.added.name, size: `${decimal(STORY.added.gb, lang)} GB`, clip: NEW, open, fresh });
    return list;
  };
  const fade = (from: number) => ramp(frame, from, from + 4) * (1 - ramp(frame, from + 24, from + 70));

  // The clip in the pointer's hand: it comes in from the edge and shrinks into its row.
  const drag = glide(frame, DRAG, DROP);
  const target = rowAt(left.x, left.y, STORY.added.row);
  const hand = { x: mix(drag, tall ? width + 80 : -160, target.x), y: mix(drag, tall ? left.y + 260 : 1180, target.y) };
  const settle = ramp(frame, DROP, DROP + 8);
  const away = glide(frame, DROP + 4, DROP + 30);
  const clip = { w: mix(settle, 160, 46), h: mix(settle, 90, 26) };

  // The stopwatch runs from the drop to the colleague's window, then holds.
  const seconds = Math.min(STORY.seconds, Math.max(0, (frame - DROP) / fps));
  const running = frame >= DROP && frame < arrive;
  const watch = ramp(frame, DROP - 12, DROP - 4);

  const label = (text: string, at: { x: number; y: number }, opacity: number) => (
    <Readout size={26} style={{ position: "absolute", left: at.x + 6, top: at.y - 50, opacity }}>
      {text}
    </Readout>
  );

  return (
    <div className="stage dark">
      <Headline lines={c.finder} />
      {label(c.macOf(STORY.from), left, enter[0])}
      {label(c.macOf(STORY.to), right, enter[1])}
      <Finder {...left} width={size.w} height={size.h} folder={STORY.project} ui={c.finderUi} enter={enter[0]} files={files(ramp(frame, DROP, DROP + 8), fade(DROP))} />
      <Finder {...right} width={size.w} height={size.h} folder={STORY.project} ui={c.finderUi} enter={enter[1]} files={files(ramp(frame, arrive, arrive + 6), fade(arrive))} />

      {frame >= DRAG && settle < 1 ? (
        <div
          className="tile"
          style={{ left: hand.x - clip.w / 2, top: hand.y - clip.h / 2, width: clip.w, height: clip.h, background: tone(NEW), boxShadow: "0 16px 30px -10px rgba(0, 0, 0, .7)" }}
        />
      ) : null}
      {frame >= DRAG ? <Cursor x={hand.x + 30 + away * 220} y={hand.y + 20 + away * 260} opacity={1 - ramp(away, 0.6, 1)} /> : null}

      <div
        style={{
          position: "absolute",
          right: margin,
          top: tall ? 1710 : 104,
          textAlign: "right",
          opacity: watch,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 22 }}>
          <Lamp state={running ? (blink ? "dl" : undefined) : frame >= arrive ? "ok" : undefined} size={44} />
          <Readout size={tall ? 84 : 104} style={{ color: "#efece5", letterSpacing: 0, textTransform: "none" }}>
            {decimal(seconds, lang)} s
          </Readout>
        </div>
        <Readout size={24} style={{ display: "block", marginTop: 6, opacity: ramp(frame, arrive, arrive + 8) }}>
          {c.later(STORY.to)}
        </Readout>
      </div>
    </div>
  );
};
