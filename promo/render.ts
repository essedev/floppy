/**
 * Renders the teaser into out/ with Motio's Node API, one bundle for every composition, then
 * copies the wide versions to the site (site/public/video/) with a poster each, a frame of the
 * first scene. Run with `pnpm render`, or
 * `pnpm render teaser-en` for some compositions only. Motio comes from ../../motio until it is
 * on npm (DECISIONS #35).
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@motiojs/bundler";
import { renderMedia, selectComposition } from "@motiojs/renderer";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const out = join(here, "out");
mkdirSync(out, { recursive: true });

const IDS = ["teaser-en", "teaser-it", "teaser-en-vertical", "teaser-it-vertical"];
/** The videos the site serves, from out/ to site/public/video/. */
const PUBLISH = ["teaser-en", "teaser-it"];

const only = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: "src/index.ts", rootDir: here });
for (const id of IDS) {
  if (only.length > 0 && !only.includes(id)) continue;
  const composition = await selectComposition({ serveUrl, id });
  const output = join(out, `${id}.mp4`);
  const started = performance.now();
  let shown = -1;
  await renderMedia({
    serveUrl,
    composition,
    codec: "h264",
    crf: 20,
    outputLocation: output,
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct !== shown) process.stderr.write(`\r${id}: ${(shown = pct)}%`);
    },
  });
  process.stderr.write("\n");
  console.log(`${relative(repo, output)}  ${Math.round(statSync(output).size / 1024)} KB  ${Math.round(performance.now() - started)} ms`);
  if (PUBLISH.includes(id)) {
    const to = join(repo, "site/public/video", `${id}.mp4`);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(output, to);
    // The poster: frame 60, the wall of clips complete under the first caption, with the
    // system FFmpeg Motio uses too.
    const poster = to.replace(/\.mp4$/, ".jpg");
    const ff = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", output, "-vf", "select=eq(n\\,60)", "-frames:v", "1", "-q:v", "3", poster]);
    if (ff.status !== 0) throw new Error(`ffmpeg could not write ${poster}: ${ff.stderr}`);
    console.log(`  -> ${relative(repo, to)}, ${relative(repo, poster)}`);
  }
}
