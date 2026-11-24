/**
 * The teaser: six scenes in a row (concept I, variant C), each cut a short fade. The same
 * component renders both shapes; the scenes recompose for the tall one.
 */
import { linearTiming, TransitionSeries } from "@motiojs/transitions";
import { fade } from "@motiojs/transitions/fade";
import { Fragment } from "react";
import type { TeaserProps } from "./brand/brand";
import { EndCard, Intro, Points, Price, Problem, Streams } from "./scenes/scenes";

/** The scenes in order, with how long each one plays (the fades overlap them). */
const SCENES = [
  { id: "intro", Scene: Intro, frames: 90 },
  { id: "problem", Scene: Problem, frames: 125 },
  { id: "streams", Scene: Streams, frames: 120 },
  { id: "price", Scene: Price, frames: 135 },
  { id: "points", Scene: Points, frames: 90 },
  { id: "end", Scene: EndCard, frames: 120 },
] as const;

const FADE_FRAMES = 12;

/** Length of the teaser in frames, at 30 fps. */
export const TEASER_FRAMES = SCENES.reduce((sum, s) => sum + s.frames, 0) - (SCENES.length - 1) * FADE_FRAMES;

/** The whole teaser in one language. */
export const Teaser = ({ lang }: TeaserProps) => (
  <TransitionSeries>
    {SCENES.map(({ id, Scene, frames }, i) => (
      <Fragment key={id}>
        {i > 0 ? (
          <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FADE_FRAMES })} />
        ) : null}
        <TransitionSeries.Sequence durationInFrames={frames} name={id}>
          <Scene lang={lang} />
        </TransitionSeries.Sequence>
      </Fragment>
    ))}
  </TransitionSeries>
);
