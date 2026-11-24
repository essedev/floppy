/**
 * Sketch B, "dub": dub techno in C minor at 102.3 BPM, one of the teaser's music sketches to
 * choose from by ear. Minor-ninth stabs (detuned saws through a ladder low-pass) feed a
 * tape-style ping-pong delay of three sixteenths, filtered and saturated in its feedback path,
 * over a soft kick on every beat, a sine sub on the root, hiss, crackle and a large dark reverb.
 * Accents: `full` (the kick drops out and the delay feeds on itself while its filters close),
 * `floppy` (the loop is emptied, then kick, sub and an open chord), `drop` and `arrive` (a dry
 * stab on the left and its answer on the right, in a two-beat hole), `led` (the last chord with
 * its root, no kick, then only the tail); a breath of noise for each of the two `lands`.
 * Run: node promo/music/sketches/sketch-b.ts
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	type Bus,
	biquad,
	blep,
	bus,
	duckCurve,
	edge,
	grid,
	ladder,
	MOMENTS,
	makeRng,
	master,
	mix,
	mtof,
	N,
	put,
	reverb,
	run,
	SR,
	sample,
	seconds,
	setBiquad,
	writeWav,
} from "../dsp.ts";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "sketch-b.wav");
const rng = makeRng(0xd0b5ec);

const FULL = seconds(MOMENTS.full);
const FLOPPY = seconds(MOMENTS.floppy);
const DROP = seconds(MOMENTS.drop);
const ARRIVE = seconds(MOMENTS.arrive);
const LED = seconds(MOMENTS.led);

// Fifteen beats between the drop and the LED (beat 0). At this tempo the faceplate lands on a
// beat too, twenty-five before the LED, and the 0.6 s between drop and arrive is one beat plus
// 13 ms, so the answer sits just behind the grid without being moved.
const g = grid(DROP, LED, 15);
/** Beat of the release: the first bar of the groove starts here. */
const R = -25;
const s16 = g.beat / 4;
const SWING = 0.56;
/** Seconds of sixteenth `p` of the bar starting at beat `bar`: swung, late by `lateMs`, humanised. */
const pos = (bar: number, p: number, sdMs = 0, lateMs = 0) =>
	g.at(bar) +
	p * s16 +
	(((p % 2) + 2) % 2 === 1 ? (SWING - 0.5) * 2 * s16 : 0) +
	(rng.gauss() * sdMs + lateMs) / 1000;
const vel = (base: number, spread = 0.1) => Math.max(0.05, base * (1 + rng.gauss() * spread));

/** A value against time from breakpoints in beats, held outside them; `log` for frequencies. */
const curve = (pts: Array<[number, number]>, log = false) => {
	const xs = pts.map(([x]) => x);
	const ys = pts.map(([, y]) => (log ? Math.log(y) : y));
	const last = pts.length - 1;
	return (t: number): number => {
		const b = (t - LED) / g.beat;
		let k = 0;
		while (k < last - 1 && b >= (xs[k + 1] as number)) k++;
		const x0 = xs[k] as number;
		const x1 = xs[k + 1] as number;
		const u = Math.min(1, Math.max(0, (b - x0) / (x1 - x0)));
		const y = (ys[k] as number) + ((ys[k + 1] as number) - (ys[k] as number)) * u;
		return log ? Math.exp(y) : y;
	};
};

const drums = bus();
const sub = bus();
const stabs = bus();
const echoIn = bus();
const send = bus();
const texture = bus();
const kicks: number[] = [];

// A soft round kick: a long sine with a slow pitch fall and almost no click.
const kick = (t: number, v = 1) => {
	kicks.push(t);
	const s0 = sample(t);
	const len = Math.round(0.45 * SR);
	let ph = 0;
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		ph += (2 * Math.PI * (48 + 52 * Math.exp(-x / 0.04) + 70 * Math.exp(-x / 0.007))) / SR;
		const s = Math.tanh(Math.sin(ph) * 1.7 * Math.exp(-x / 0.15)) * 0.34 * v;
		put(drums, s0 + i, s * Math.min(1, x / 0.0015) * edge(i, len, 1, 4000));
	}
};

const shaker = (t: number, v: number, pan: number) => {
	const s0 = sample(t);
	const len = Math.round(0.12 * SR);
	const bp = biquad("bp", 4800 + rng.next() * 900, 1.1);
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		const env = Math.min(1, x / 0.009) * Math.exp(-x / 0.026);
		const s = run(bp, rng.noise()) * env * 0.11 * v * edge(i, len, 8, 400);
		put(drums, s0 + i, s, pan);
		put(send, s0 + i, s * 0.5, pan);
	}
};

// A copy reaching the slot: a short breath of noise with a slow attack, because these two moments
// fall between grid positions and anything percussive there would flam against the kick.
const slot = (t: number, v: number, pan: number) => {
	const len = Math.round(0.2 * SR);
	const s0 = sample(t) - Math.round(0.03 * SR);
	const bp = biquad("bp", 1500, 1.6);
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		const env = Math.min(1, (x / 0.03) ** 2) * Math.exp(-Math.max(0, x - 0.03) / 0.035);
		const s = run(bp, rng.noise()) * env * 0.26 * v * edge(i, len, 8, 400);
		put(stabs, s0 + i, s, pan);
		put(echoIn, s0 + i, s * 0.6, pan);
	}
};

// Sine sub, driven a little off centre so it has a second and a third harmonic for small speakers.
const subNote = (t: number, dur: number, midi: number, v = 1, decay = 0) => {
	const s0 = sample(t);
	const rel = 0.07;
	const len = Math.round((dur + rel) * SR);
	const w = (2 * Math.PI * mtof(midi)) / SR;
	const bias = Math.tanh(0.3);
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		const env =
			Math.min(1, x / 0.012) *
			(decay > 0 ? Math.exp(-x / decay) : 1) *
			(x < dur ? 1 : Math.max(0, 1 - (x - dur) / rel));
		put(sub, s0 + i, (Math.tanh(Math.sin(w * i) * 1.5 + 0.3) - bias) * 0.4 * env * v);
	}
};

/** The stab filter's resting cutoff: dark at the start, closing in the stall, open in the groove. */
const toneAt = curve(
	[
		[-37, 620],
		[-32, 1150],
		[-27, 400],
		[R, 1450],
		[-13, 1450],
		[-1, 1900],
	],
	true,
);

type StabOptions = {
	v?: number;
	/** Resting cutoff in Hz; by default the drifting curve at the stab's time. */
	tone?: number;
	decay?: number;
	/** Levels of the direct sound, of the feed into the delay and of the reverb send. */
	dry?: number;
	echo?: number;
	room?: number;
	/** With a pan, the stab is summed to mono and placed; without, it keeps its own width. */
	pan?: number;
};
const DETUNE = [-13, -6, 0, 5, 12];
// A chord stab: five detuned saws per note across the stereo field, through one ladder low-pass
// per side whose cutoff falls from an opening blip to the resting value.
const stab = (t: number, notes: number[], o: StabOptions = {}) => {
	const { v = 1, decay = 0.2, dry = 1, echo = 0.8, room = 0.3 } = o;
	const tone =
		o.tone ?? toneAt(t) * (1 + 0.2 * Math.sin(2 * Math.PI * 0.09 * t)) * (0.9 + 0.2 * rng.next());
	const s0 = sample(t);
	const len = Math.round(decay * 7 * SR);
	const l = new Float32Array(len);
	const r = new Float32Array(len);
	for (const m of notes) {
		const f = mtof(m);
		for (const [k, cents] of DETUNE.entries()) {
			let p = rng.next();
			const dt = (f * 2 ** ((cents + rng.gauss() * 1.5) / 1200)) / SR;
			const a = (((k - 2) * 0.3 + 1) * Math.PI) / 4;
			const gl = Math.cos(a);
			const gr = Math.sin(a);
			for (let i = 0; i < len; i++) {
				p += dt;
				if (p >= 1) p -= 1;
				const s = 2 * p - 1 - blep(p, dt);
				l[i] = (l[i] as number) + s * gl;
				r[i] = (r[i] as number) + s * gr;
			}
		}
	}
	const fl = ladder();
	const fr = ladder();
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		const n = s0 + i;
		const cutoff = tone * (1 + 2.2 * Math.exp(-x / 0.07));
		const env = Math.min(1, x / 0.006) * Math.exp(-x / decay) * edge(i, len, 1, 480) * v;
		const yl = fl((l[i] as number) * 0.07, cutoff, 1.1) * env;
		const yr = fr((r[i] as number) * 0.07, cutoff, 1.1) * env;
		if (n < 0 || n >= N) continue;
		if (o.pan === undefined) {
			stabs.l[n] = (stabs.l[n] as number) + yl * dry;
			stabs.r[n] = (stabs.r[n] as number) + yr * dry;
		} else put(stabs, n, (yl + yr) * 0.5 * dry, o.pan);
		// The delay is fed on its left input, so the echoes start on the left and cross over.
		echoIn.l[n] = (echoIn.l[n] as number) + (yl + yr) * 0.6 * echo;
		echoIn.r[n] = (echoIn.r[n] as number) + (yl + yr) * 0.12 * echo;
		send.l[n] = (send.l[n] as number) + yl * room;
		send.r[n] = (send.r[n] as number) + yr * room;
	}
};

// Harmony: one chord, Cm9 without its root (Eb, G, Bb, D), and the same shape a fourth down
// (Bb, D, F, A: a suspended thirteenth over the C of the sub), moved in parallel like a sampled
// chord played on two keys. The root is the sub's until the last chord.
const CM9 = [51, 55, 58, 62];
const LOW = CM9.map((m) => m - 5);
const C2 = 36;

// The opening, while the wall builds: four kicks and the stabs under a dark filter, no sub.
for (let b = -36; b <= -33; b++)
	kick(g.at(b) + (rng.gauss() * 1) / 1000, vel(b === -36 ? 0.75 : 0.9, 0.04));
stab(pos(-36, -1, 3, 10), CM9, { v: 0.5, echo: 0.6 });
stab(pos(-36, 3, 5, 14), CM9, { v: 0.9 });
stab(pos(-36, 10, 5, 14), CM9, { v: 0.8 });

// The stall: a stab where the next kick was due, then the pattern keeps feeding the delay while
// its direct sound sinks, so what is left is the loop repeating itself.
stab(FULL, CM9, { v: 0.95, dry: 0.8, echo: 1 });
stab(pos(-32, 6, 5, 14), CM9, { v: 0.85, dry: 0.6, echo: 1.1 });
stab(pos(-32, 10, 5, 14), CM9, { v: 0.85, dry: 0.45, echo: 1.2 });
stab(pos(-28, 3, 5, 14), CM9, { v: 0.85, dry: 0.3, echo: 1.3 });
stab(pos(-28, 6, 5, 14), CM9, { v: 0.8, dry: 0.2, echo: 1.3 });

// The groove: six bars from the release. Stabs as [sixteenth, chord, velocity] per bar, off the
// beat and about 14 ms behind it; the third bar keeps only its first stab, for the hole.
const PATTERN: Array<Array<[number, number[], number]>> = [
	[[10, CM9, 0.85]],
	[
		[3, CM9, 1],
		[10, LOW, 0.85],
	],
	[[3, CM9, 1]],
	[
		[3, CM9, 1],
		[10, CM9, 0.8],
	],
	[
		[3, CM9, 1],
		[10, LOW, 0.9],
		[14, LOW, 0.5],
	],
	[
		[3, CM9, 1],
		[10, CM9, 0.85],
	],
];
// Sub as [sixteenth, length in sixteenths, interval from the root, velocity].
const SUB: Array<[number, number, number, number]> = [
	[0, 3, 0, 1],
	[6, 1.5, 0, 0.7],
	[10, 3.2, 0, 0.9],
];

kick(FLOPPY, 1.1);
stab(FLOPPY + 0.006, CM9, { v: 1.15, tone: 2500, decay: 0.3, room: 0.5 });
for (const [k, bar] of PATTERN.entries()) {
	const at = R + 4 * k;
	const hole = k === 2;
	for (let b = 0; b < 4; b++) {
		if (hole && b >= 2) continue;
		if (k > 0 || b > 0) kick(g.at(at + b) + (rng.gauss() * 1) / 1000, vel(1, 0.04));
		if (k < 3) continue;
		shaker(pos(at + b, 2, 5, 7), vel(b % 2 ? 0.9 : 0.7, 0.18), 0.3);
		if (rng.next() < 0.35) shaker(pos(at + b, 3, 6, 7), vel(0.35, 0.25), 0.4);
	}
	for (const [p, len, iv, v] of SUB) {
		if (hole && p >= 8) continue;
		subNote(pos(at, p, 2), len * s16, C2 + iv, vel(v, 0.05));
	}
	// A pickup on the fifth below, in two bars only.
	if (k === 1 || k === 4) subNote(pos(at, 14, 2), 1.4 * s16, C2 - 5, vel(0.7, 0.05));
	for (const [p, notes, v] of bar) stab(pos(at, p, 5, 14), notes, { v: vel(v, 0.1) });
}

// The copies reaching the slot, light and off the grid, the first to the left of the second.
for (const [k, frame] of MOMENTS.lands.entries())
	slot(seconds(frame), k === 0 ? 0.8 : 0.9, k === 0 ? -0.25 : 0.25);

// Drop and arrive: the same stab twice, left then right, with no kick or sub under them. Only the
// answer feeds the delay, so the haze comes back out of the second Mac.
stab(DROP, CM9, { v: 1.2, tone: 1900, decay: 0.2, pan: -0.8, echo: 0, room: 0.2 });
stab(ARRIVE, CM9, { v: 1.05, tone: 1650, decay: 0.2, pan: 0.8, echo: 0.55, room: 0.2 });

// The LED: one more kick a beat before it, then the chord with its root and the sub. No kick
// under it and nothing after it.
kick(g.at(-1), 0.95);
stab(LED, [48, ...CM9], { v: 0.9, tone: 2100, decay: 0.75, echo: 0.7, room: 0.45 });
subNote(LED, 2.6, C2, 1.05, 0.9);

// Tape hiss and crackle under everything, from the first frame.
{
	const [hpL, hpR] = [biquad("hp", 900), biquad("hp", 900)];
	const [lpL, lpR] = [biquad("lp", 6500), biquad("lp", 6500)];
	const crack = biquad("bp", 2400, 0.9);
	for (let n = 0; n < N; n++) {
		const level = Math.min(1, n / SR / 0.3);
		texture.l[n] = run(lpL, run(hpL, rng.noise())) * 0.022 * level;
		texture.r[n] = run(lpR, run(hpR, rng.noise())) * 0.022 * level;
		if (rng.next() < 6 / SR) {
			const a = 0.04 + rng.next() ** 2 * 0.22;
			const side = rng.next() < 0.5 ? texture.l : texture.r;
			side[n] = (side[n] as number) + run(crack, a) * level;
		} else run(crack, 0);
	}
}

// The delay's controls against time, as a hand on the desk would ride them.
const feedbackAt = curve([
	[-37, 0.5],
	[-32, 0.5],
	[-30.5, 1.08],
	[-28, 1.15],
	[-25.8, 1.15],
	// Feedback off for one delay time before the release: the loop is empty when the kick enters.
	[-25.75, 0],
	[-25.01, 0],
	[R, 0.56],
	[-15.6, 0.56],
	[-15.2, 0.35],
	[-14.1, 0.35],
	[-14, 0.6],
	[-1, 0.58],
	[0, 0.66],
	[7, 0.6],
]);
const lowPassAt = curve(
	[
		[-37, 1400],
		[-32, 2400],
		[-30, 1200],
		[-26, 620],
		[-25.01, 620],
		[R, 3400],
		[-23, 2300],
		[-13, 2300],
		[-5, 2700],
		[0, 2900],
		[3, 1200],
		[7, 600],
	],
	true,
);
const highPassAt = curve(
	[
		[-37, 150],
		[-32, 150],
		[-26, 230],
		[-25.01, 230],
		[R, 150],
	],
	true,
);
const resonanceAt = curve([
	[-32, 0.6],
	[-30, 1],
	[-25.01, 1],
	[R, 0.6],
]);
const returnAt = curve([
	[-37, 1],
	[-32, 1],
	// Held back while the loop feeds on itself, or the stall would come out louder than the groove.
	[-30, 0.62],
	[-25.75, 0.62],
	[-25.05, 0.3],
	[R, 1],
	[-15.7, 1],
	[-15.2, 0.3],
	[-14, 0.3],
	[-13.2, 1],
]);

/**
 * The echo of a bus: a stereo delay of three sixteenths whose feedback crosses sides, with a
 * low-pass, a high-pass and a saturation in the loop and a slow wobble of its time.
 */
const echo = (input: Bus): Bus => {
	const out = bus();
	const size = SR;
	const bufL = new Float32Array(size);
	const bufR = new Float32Array(size);
	const [lpL, lpR] = [biquad("lp", 2000, 0.6), biquad("lp", 2000, 0.6)];
	const [hpL, hpR] = [biquad("hp", 150), biquad("hp", 150)];
	const base = 3 * s16 * SR;
	const CROSS = 0.85;
	const read = (buf: Float32Array, at: number) => {
		const i0 = Math.floor(at);
		const fr = at - i0;
		const a = buf[((i0 % size) + size) % size] as number;
		const b = buf[(((i0 + 1) % size) + size) % size] as number;
		return a + (b - a) * fr;
	};
	// Beyond unity the loop is held by this curve, which also thickens what piles up.
	const sat = (x: number) => Math.tanh(x * 1.4) / 1.4;
	let fb = 0;
	let ret = 1;
	for (let n = 0; n < N; n++) {
		const t = n / SR;
		if (n % 32 === 0) {
			const lp = lowPassAt(t) * (1 + 0.15 * Math.sin(2 * Math.PI * 0.13 * t + 1));
			const hp = highPassAt(t);
			const q = resonanceAt(t);
			setBiquad(lpL, "lp", lp, q);
			setBiquad(lpR, "lp", lp, q);
			setBiquad(hpL, "hp", hp);
			setBiquad(hpR, "hp", hp);
			fb = feedbackAt(t);
			ret = returnAt(t);
		}
		// Wow and flutter: a few cents of pitch drift that adds up over the repeats.
		const wow = (ph: number) =>
			0.0024 * SR * Math.sin(2 * Math.PI * 0.31 * t + ph) +
			0.00005 * SR * Math.sin(2 * Math.PI * 5.3 * t + ph * 2);
		const yl = read(bufL, n - base - wow(0));
		const yr = read(bufR, n - base * 1.003 - wow(1.9));
		out.l[n] = yl * ret;
		out.r[n] = yr * ret;
		const fl = sat(run(hpL, run(lpL, yl)));
		const fr = sat(run(hpR, run(lpR, yr)));
		bufL[n % size] = (input.l[n] as number) + fb * (CROSS * fr + (1 - CROSS) * fl);
		bufR[n % size] = (input.r[n] as number) + fb * (CROSS * fl + (1 - CROSS) * fr);
	}
	return out;
};

const haze = echo(echoIn);
for (let n = 0; n < N; n++) {
	send.l[n] = (send.l[n] as number) + (haze.l[n] as number) * 0.4;
	send.r[n] = (send.r[n] as number) + (haze.r[n] as number) * 0.4;
}
const room = reverb(send, 0.92, 0.5, 220, 3200);
const pump = duckCurve(kicks, 0.5, 0.11);
const m = mix([
	{ bus: drums, gain: 0.9 },
	{ bus: sub, gain: 0.45, duck: pump, duckAmount: 1 },
	{ bus: stabs, gain: 2.6, duck: pump, duckAmount: 0.4 },
	{ bus: haze, gain: 3.4, duck: pump, duckAmount: 0.7 },
	{ bus: room, gain: 6, duck: pump, duckAmount: 0.4 },
	{ bus: texture, gain: 1.3, duck: pump, duckAmount: 0.3 },
]);
const out = master(m.l, m.r, {
	eq: [
		["peak", 320, 0.9, -1.5],
		["hshelf", 7000, 0.7, -2],
	],
	ratio: 1.6,
	fadeStart: N / SR - 1.9,
});
const peak = writeWav(OUT, out.l, out.r, rng);

const beatOf = (t: number) => ((t - LED) / g.beat).toFixed(2);
console.log(`wrote ${OUT}`);
console.log(`tempo ${g.bpm.toFixed(2)} BPM, swing ${Math.round(SWING * 100)}%, C minor`);
console.log(
	`beats from the LED: full ${beatOf(FULL)}, floppy ${beatOf(FLOPPY)}, drop ${beatOf(DROP)}, arrive ${beatOf(ARRIVE)}, cuts ${MOMENTS.cuts.map((f) => beatOf(seconds(f))).join(" ")}`,
);
console.log(
	`integrated ${out.lufs.toFixed(2)} LUFS (internal meter), sample peak ${peak.toFixed(2)} dBFS`,
);
