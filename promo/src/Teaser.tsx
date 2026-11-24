/**
 * The teaser: seven scenes in a row (concept I, variant C, its copy revised on 24/11/2026). Each
 * cut is a flat field pushing the previous one out, so two captions never sit on top of each
 * other. The same component renders both shapes; the scenes recompose for the tall one.
 */
import { springTiming, TransitionSeries } from "@motiojs/transitions";
import { slide } from "@motiojs/transitions/slide";
import { Fragment } from "react";
import { type TeaserProps, useLayout } from "./brand/brand";
import { EndCard, Fit, InFinder, Intro, Keeps, Points, Price } from "./scenes/scenes";

/** The scenes in order, with how long each one plays (the cuts overlap them). */
const SCENES = [
  { id: "intro", Scene: Intro, frames: 90 },
  { id: "fit", Scene: Fit, frames: 105 },
  { id: "keeps", Scene: Keeps, frames: 120 },
  { id: "finder", Scene: InFinder, frames: 105 },
  { id: "price", Scene: Price, frames: 135 },
  { id: "points", Scene: Points, frames: 80 },
  { id: "end", Scene: EndCard, frames: 120 },
] as const;

const CUT_FRAMES = 16;
const timing = springTiming({ config: { damping: 200 }, durationInFrames: CUT_FRAMES });

/** Length of the teaser in frames, at 30 fps. */
export const TEASER_FRAMES = SCENES.reduce((sum, s) => sum + s.frames, 0) - (SCENES.length - 1) * CUT_FRAMES;

/** The whole teaser in one language. */
export const Teaser = ({ lang }: TeaserProps) => {
  const { tall } = useLayout();
  const presentation = slide({ direction: tall ? "from-bottom" : "from-right" });
  return (
    <TransitionSeries>
      {SCENES.map(({ id, Scene, frames }, i) => (
        <Fragment key={id}>
          {i > 0 ? (
            <TransitionSeries.Transition presentation={presentation} timing={timing} />
          ) : null}
          <TransitionSeries.Sequence durationInFrames={frames} name={id}>
            <Scene lang={lang} />
          </TransitionSeries.Sequence>
        </Fragment>
      ))}
    </TransitionSeries>
  );
};
