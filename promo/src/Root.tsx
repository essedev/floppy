/** The compositions: the teaser in both languages, wide for the site and tall for social posts. */
import { Composition } from "@motiojs/motio";
import type { TeaserProps } from "./brand/brand";
import { TEASER_FRAMES, Teaser } from "./Teaser";

const SHAPES = [
  { suffix: "", width: 1920, height: 1080 },
  { suffix: "-vertical", width: 1080, height: 1920 },
] as const;

/** Every composition render.ts knows: teaser-en, teaser-it, and their -vertical versions. */
export const Root = () => (
  <>
    {(["en", "it"] as const).flatMap((lang) =>
      SHAPES.map((s) => (
        <Composition<TeaserProps>
          key={`${lang}${s.suffix}`}
          id={`teaser-${lang}${s.suffix}`}
          component={Teaser}
          width={s.width}
          height={s.height}
          fps={30}
          durationInFrames={TEASER_FRAMES}
          defaultProps={{ lang }}
        />
      )),
    )}
  </>
);
