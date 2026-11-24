/**
 * The teaser (concept I, variant C, DECISIONS #35): the space a team's video takes and how
 * Floppy answers it, in one continuous shot; the Finder on two Macs; the price; where the
 * files stay; the end card. The same component renders both shapes, and the scenes recompose
 * for the tall one. Each cut is a field pushing the previous one out.
 */
import { springTiming, TransitionSeries, type TransitionTiming } from "@motiojs/transitions";
import { slide } from "@motiojs/transitions/slide";
import { Fragment } from "react";
import { type TeaserProps, useLayout } from "./brand/brand";
import { End, Yours } from "./scenes/Closing";
import { Price } from "./scenes/Price";
import { Space } from "./scenes/Space";
import { Together } from "./scenes/Together";
import { CUT_FRAMES, END, PRICE, SPACE, TEASER_FRAMES, TOGETHER, YOURS } from "./timeline";

/** The scenes in order; `rise` marks a cut that comes up from below on the wide frame too. */
const SCENES = [
  { id: "space", Scene: Space, frames: SPACE.frames, rise: false },
  { id: "together", Scene: Together, frames: TOGETHER.frames, rise: false },
  { id: "price", Scene: Price, frames: PRICE.frames, rise: false },
  { id: "yours", Scene: Yours, frames: YOURS.frames, rise: true },
  { id: "end", Scene: End, frames: END.frames, rise: true },
] as const;

const spring = springTiming({ config: { damping: 200 }, durationInFrames: CUT_FRAMES });

/**
 * The spring, moving a scene by whole pixels over `extent`. A slide at a fraction of a pixel
 * is drawn differently from one render to the next (found with `motio check determinism`: a
 * linear slide, which lands on whole pixels, and a spring fade are both stable).
 */
const whole = (extent: number): TransitionTiming => ({
  getDurationInFrames: spring.getDurationInFrames,
  getProgress: (at) => Math.round(spring.getProgress(at) * extent) / extent,
});

export { TEASER_FRAMES };

/** The whole teaser in one language. */
export const Teaser = ({ lang }: TeaserProps) => {
  const { tall, width, height } = useLayout();
  return (
    <TransitionSeries>
      {SCENES.map(({ id, Scene, frames, rise }, i) => (
        <Fragment key={id}>
          {i > 0 ? (
            <TransitionSeries.Transition
              presentation={slide({ direction: tall || rise ? "from-bottom" : "from-right" })}
              timing={whole(tall || rise ? height : width)}
            />
          ) : null}
          <TransitionSeries.Sequence durationInFrames={frames} name={id}>
            <Scene lang={lang} />
          </TransitionSeries.Sequence>
        </Fragment>
      ))}
    </TransitionSeries>
  );
};
