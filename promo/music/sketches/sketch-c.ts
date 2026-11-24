/**
 * Sketch C, "electro": early-eighties electro-funk on a drum machine, G minor pentatonic at
 * 122.7 BPM with sixteenths swung at 54%. An 808-style kit computed from scratch (a long sine
 * kick tuned to G1, a snare of two tones and noise, a clap of four noise bursts, hats gated out
 * of six free-running square waves), a pulse-wave bass riff with glide and pulse-width
 * modulation, and a narrow-pulse lead with portamento and one slapback echo that answers it.
 * One of the sketches the teaser's music is chosen from by ear; nothing imports it.
 *
 * Accents: `full` (the bar is cut one sixteenth short, the bass and the kick stop, a hat stuck
 * in a three-sixteenth loop and a held A flat rub against the key), `floppy` (the whole kit and
 * the riff), `drop` and `arrive` (the lead's blip on the left, its answer a fourth up on the
 * right, alone over a kick's tail), `led` (kick, a Gm7 stab, the bass note's tail).
 *
 * Run: node promo/music/sketches/sketch-c.ts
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
	run,
	SR,
	sample,
	seconds,
	writeWav,
} from "../dsp.ts";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "sketch-c.wav");
const rng = makeRng(0xf10bb7);

const FULL = seconds(MOMENTS.full);
const FLOPPY = seconds(MOMENTS.floppy);
const DROP = seconds(MOMENTS.drop);
const ARRIVE = seconds(MOMENTS.arrive);
const LED = seconds(MOMENTS.led);

// Eighteen beats between the drop and the LED put the faceplate on a beat as well (beat -30,
// twelve before the drop), so bars are counted from there: the drop opens a bar and the LED
// falls on the third beat of the last one.
const g = grid(DROP, LED, 18);
const s16 = g.beat / 4;
const SWING = 0.54;

/** Seconds of sixteenth `p` (fractions allowed) in the bar starting at beat `bar`, swung. */
const swung = (bar: number, p: number) => {
	const pair = Math.floor(p / 2);
	const r = p - pair * 2;
	const inPair = r < 1 ? r * 2 * SWING : 2 * SWING + (r - 1) * 2 * (1 - SWING);
	return g.at(bar) + (pair * 2 + inPair) * s16;
};
// A machine's clock wanders by a fraction of a millisecond; what moves a part is its fixed lag
// behind the clock (`lateMs`), the same on every hit.
const tick = (bar: number, p: number, lateMs = 0) =>
	swung(bar, p) + lateMs / 1000 + rng.gauss() * 0.0005;
const vel = (base: number, spread = 0.03) => Math.max(0.05, base * (1 + rng.gauss() * spread));

const kickBus = bus();
const drums = bus();
const hatBus = bus();
const bassBus = bus();
const leadBus = bus();
const heldBus = bus();
const stabBus = bus();

/** A band-limited pulse wave of width `w`, without its DC offset. */
const pulse = (p: number, dt: number, w: number) =>
	(p < w ? 1 : -1) + blep(p, dt) - blep((p + 1 - w) % 1, dt) - (2 * w - 1);

// The kit.

type Hit = { t: number; v: number; decay: number };
const kicks: Hit[] = [];
const hats: Hit[] = [];

// G1, the key's root: the kick's tail and the bass agree instead of beating.
const KICK_HZ = mtof(31);
/** Kicks as one voice: a new hit cuts the tail of the one before, as on a drum machine. */
const renderKicks = () => {
	kicks.sort((a, b) => a.t - b.t);
	kicks.forEach((k, i) => {
		const s0 = sample(k.t);
		const next = kicks[i + 1];
		const len = Math.min(
			Math.round(k.decay * 7 * SR),
			next ? sample(next.t) - s0 : Number.POSITIVE_INFINITY,
		);
		let ph = 0;
		for (let j = 0; j < len; j++) {
			const x = j / SR;
			ph +=
				(2 * Math.PI * (KICK_HZ * (1 + 1.8 * Math.exp(-x / 0.028)) + 160 * Math.exp(-x / 0.003))) /
				SR;
			// The drive adds odd harmonics, which is where a laptop speaker hears a 49 Hz kick.
			const body = Math.tanh(Math.sin(ph) * 2.2) * Math.exp(-x / k.decay);
			const click = j < 96 ? rng.noise() * 0.18 * (1 - j / 96) : 0;
			put(kickBus, s0 + j, (body + click) * 0.8 * k.v * edge(j, len, 4, 144));
		}
	});
};

const snare = (t: number, v: number) => {
	const s0 = sample(t);
	const len = Math.round(0.3 * SR);
	const hp = biquad("hp", 2200, 0.8);
	const lp = biquad("lp", 9500);
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		const bend = 1 + 0.25 * Math.exp(-x / 0.008);
		const tones =
			Math.sin(2 * Math.PI * 186 * bend * x) * 0.5 * Math.exp(-x / 0.055) +
			Math.sin(2 * Math.PI * 332 * bend * x) * 0.3 * Math.exp(-x / 0.03);
		const snap = run(lp, run(hp, rng.noise())) * 0.55 * Math.exp(-x / 0.085);
		put(drums, s0 + i, (tones + snap) * 0.7 * v * edge(i, len, 4, 400));
	}
};

const CLAP_BURSTS = [0, 0.0095, 0.019, 0.0285];
const clap = (t: number, v: number) => {
	const s0 = sample(t);
	const len = Math.round(0.4 * SR);
	const bp = biquad("bp", 1150, 1.4);
	const hp = biquad("hp", 600);
	const last = CLAP_BURSTS[CLAP_BURSTS.length - 1] as number;
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		let env = 0;
		for (const b of CLAP_BURSTS) if (x >= b && x < b + 0.0095) env = Math.exp(-(x - b) / 0.0045);
		if (x >= last) env = Math.max(env, 0.55 * Math.exp(-(x - last) / 0.075));
		put(drums, s0 + i, run(hp, run(bp, rng.noise())) * env * 1.6 * v * edge(i, len, 4, 400), -0.15);
	}
};

const tom = (t: number, v: number, hz: number, pan: number) => {
	const s0 = sample(t);
	const len = Math.round(0.5 * SR);
	let ph = 0;
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		ph += (2 * Math.PI * hz * (1 + 0.5 * Math.exp(-x / 0.03))) / SR;
		const s =
			Math.sin(ph) * Math.exp(-x / 0.13) + (i < 144 ? rng.noise() * 0.1 * (1 - i / 144) : 0);
		put(drums, s0 + i, s * 0.6 * v * edge(i, len, 4, 400), pan);
	}
};

// The hats' metal: six square waves at a drum machine's ratios, running for the whole piece.
// A hat is only a gate on this signal, so no two hits start on the same phase.
const metal = new Float32Array(N);
{
	const freqs = [205.3, 304.4, 369.6, 522.7, 540, 800];
	const ph = freqs.map(() => rng.next());
	const bp = biquad("bp", 8200, 0.9);
	const hp = biquad("hp", 6800, 0.9);
	let sum = 0;
	for (let n = 0; n < N; n++) {
		let s = 0;
		freqs.forEach((f, j) => {
			const dt = f / SR;
			const p = ((ph[j] as number) + dt) % 1;
			ph[j] = p;
			s += pulse(p, dt, 0.5);
		});
		const y = run(hp, run(bp, s / 6));
		metal[n] = y;
		sum += y * y;
	}
	const norm = 0.25 / Math.sqrt(sum / N);
	for (let n = 0; n < N; n++) metal[n] = (metal[n] as number) * norm;
}
/** Hats as one voice: each hit chokes the one before, which is what closes an open hat. */
const renderHats = () => {
	hats.sort((a, b) => a.t - b.t);
	hats.forEach((h, i) => {
		const s0 = sample(h.t);
		const next = hats[i + 1];
		const len = Math.min(
			Math.round(h.decay * 6 * SR) + 240,
			next ? sample(next.t) - s0 : Number.POSITIVE_INFINITY,
		);
		for (let j = 0; j < len; j++) {
			const n = s0 + j;
			if (n < 0 || n >= N) continue;
			put(
				hatBus,
				n,
				(metal[n] as number) * Math.exp(-j / SR / h.decay) * h.v * edge(j, len, 8, 96),
				0.25,
			);
		}
	});
};

// The synths.

type Note = {
	t: number;
	dur: number;
	midi: number;
	vel: number;
	/** Glide from the note before without restarting the envelopes, if it is still held. */
	slide?: boolean;
	accent?: boolean;
	pan?: number;
	/** Semitones the attack starts away from the note, gone in about 30 ms. */
	chirp?: number;
	/** Seconds of amplitude decay while the note is held; none when absent. */
	decay?: number;
	/** Scales the filter envelope. */
	bright?: number;
	/** Seconds the filter takes to close on this note, instead of the patch's. */
	close?: number;
};
type Patch = {
	width: (t: number) => number;
	base: number;
	envAmt: number;
	envDecay: number;
	res: number;
	glide: number;
	release: number;
	level: number;
};

/** A monophonic pulse synth through the ladder filter: one phase, one filter, one note at a time. */
const mono = (out: Bus, notes: Note[], patch: Patch) => {
	const seq = [...notes].sort((a, b) => a.t - b.t);
	const first = seq[0];
	const last = seq[seq.length - 1];
	if (!first || !last) return;
	const lp = ladder();
	const atk = 1 - Math.exp(-1 / (0.0015 * SR));
	const rel = 1 - Math.exp(-1 / (patch.release * SR));
	const glide = 1 - Math.exp(-1 / (patch.glide * SR));
	let k = -1;
	let cur = first;
	let ph = 0;
	let pitch = first.midi;
	let amp = 0;
	let on = 0;
	let off = 0;
	const end = Math.min(N, sample(last.t + last.dur + 0.3));
	for (let n = Math.max(0, sample(first.t)); n < end; n++) {
		for (let nx = seq[k + 1]; nx && sample(nx.t) <= n; nx = seq[k + 1]) {
			k++;
			cur = nx;
			if (!(cur.slide && n <= off + 0.01 * SR)) {
				on = n;
				pitch = cur.midi;
			}
			off = sample(cur.t + cur.dur);
		}
		const x = (n - on) / SR;
		pitch += (cur.midi - pitch) * glide;
		const dt = mtof(pitch + (cur.chirp ?? 0) * Math.exp(-x / 0.009)) / SR;
		ph += dt;
		if (ph >= 1) ph -= 1;
		const target = n < off ? cur.vel * (cur.decay ? Math.exp(-x / cur.decay) : 1) : 0;
		amp += (target - amp) * (target > amp ? atk : rel);
		const cutoff =
			patch.base +
			patch.envAmt *
				(cur.accent ? 1.6 : 1) *
				(cur.bright ?? 1) *
				Math.exp(-x / (cur.close ?? patch.envDecay));
		const y = lp(pulse(ph, dt, patch.width(n / SR)) * 0.7, cutoff, patch.res);
		put(out, n, y * amp * patch.level, cur.pan ?? 0);
	}
};

const BASS: Patch = {
	width: (t) => 0.33 + 0.13 * Math.sin(2 * Math.PI * 0.83 * t),
	// The filter never closes below the fourth harmonic of the root: small speakers have no 98 Hz.
	base: 420,
	envAmt: 2400,
	envDecay: 0.1,
	res: 1.3,
	glide: 0.016,
	release: 0.01,
	level: 0.42,
};
const LEAD: Patch = {
	width: (t) => 0.24 + 0.05 * Math.sin(2 * Math.PI * 5.1 * t),
	base: 1800,
	envAmt: 2600,
	envDecay: 0.12,
	res: 0.7,
	glide: 0.022,
	release: 0.012,
	level: 0.3,
};

const stab = (t: number, dur: number, chord: number[], v: number) => {
	const s0 = sample(t);
	const rel = 0.04;
	const len = Math.round((dur + rel) * SR);
	const lp = ladder();
	const ph = chord.map(() => rng.next());
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		let s = 0;
		chord.forEach((m, j) => {
			const dt = mtof(m) / SR;
			const p = ((ph[j] as number) + dt) % 1;
			ph[j] = p;
			s += pulse(p, dt, 0.36 + 0.05 * j);
		});
		const env =
			Math.min(1, x / 0.002) *
			Math.exp(-x / 0.3) *
			(x < dur ? 1 : Math.max(0, 1 - (x - dur) / rel));
		const y = lp((s / chord.length) * 0.9, 700 + 5200 * Math.exp(-x / 0.06), 0.9);
		put(stabBus, s0 + i, y * env * 0.5 * v * edge(i, len, 8, 96), -0.15);
	}
};

// The parts, one bar of sixteenths each.

type Step = { p: number; m: number; l: number; acc?: boolean; slide?: boolean };
const NOTE = {
	D2: 38,
	F2: 41,
	G2: 43,
	BB2: 46,
	C3: 48,
	D3: 50,
	G3: 55,
	BB4: 70,
	D5: 74,
	F5: 77,
	G5: 79,
};
const { D2, F2, G2, BB2, C3, D3, G3, BB4, D5, F5, G5 } = NOTE;

// The riff answers itself an octave up (step 11); when the lead is there, the lead answers.
const RIFF_A: Step[] = [
	{ p: 0, m: G2, l: 1.5, acc: true },
	{ p: 3, m: G2, l: 0.8 },
	{ p: 6, m: BB2, l: 0.9 },
	{ p: 7, m: C3, l: 1.3, slide: true },
	{ p: 10, m: G2, l: 0.8 },
	{ p: 11, m: G3, l: 0.6, acc: true },
	{ p: 14, m: F2, l: 0.9 },
	{ p: 15, m: D2, l: 0.9, slide: true },
];
const RIFF_B: Step[] = [
	{ p: 0, m: G2, l: 1.5, acc: true },
	{ p: 3, m: G2, l: 0.8 },
	{ p: 6, m: D3, l: 0.8, acc: true },
	{ p: 7, m: C3, l: 0.9, slide: true },
	{ p: 8, m: BB2, l: 1.4, slide: true },
	{ p: 10, m: G2, l: 0.8 },
	{ p: 13, m: F2, l: 0.9 },
	{ p: 14, m: G2, l: 1.2, slide: true },
];
// The lead's question falls to the fifth, its answer climbs to the root.
const LEAD_Q: Step[] = [
	{ p: 9, m: G5, l: 0.7 },
	{ p: 10, m: G5, l: 0.7 },
	{ p: 11, m: F5, l: 0.9 },
	{ p: 13, m: D5, l: 1.8, slide: true },
];
const LEAD_A: Step[] = [
	{ p: 9, m: BB4, l: 0.7 },
	{ p: 10, m: D5, l: 0.8, slide: true },
	{ p: 11, m: F5, l: 0.9 },
	{ p: 13, m: G5, l: 1.8, slide: true },
];
const KICK_A = [0, 3, 6, 10];
const KICK_B = [0, 3, 7, 10, 13];
const BACKBEAT = [4, 12];
// The hats' accents: programmed, the same in every bar.
const HAT = [0.8, 0.35, 0.6, 0.4, 0.8, 0.35, 0.6, 0.45, 0.8, 0.35, 0.6, 0.4, 0.8, 0.35, 0.65, 0.5];
const GM7 = [62, 65, 70];
const F_OVER_G = [60, 65, 69];

type Range = { from?: number; to?: number; until?: number };
const within = (p: number, t: number, o: Range) =>
	p >= (o.from ?? 0) && p < (o.to ?? 16) && t < (o.until ?? Number.POSITIVE_INFINITY) - 0.004;

const bassNotes: Note[] = [];
const leadNotes: Note[] = [];

const drumBar = (
	bar: number,
	o: Range & {
		kicks: number[];
		backbeat?: number[];
		ghosts?: number[];
		open?: number[];
		level?: number;
	},
) => {
	const level = o.level ?? 1;
	for (const p of o.kicks) {
		const t = tick(bar, p);
		if (within(p, t, o))
			kicks.push({ t, v: vel(p === 0 ? 1 : 0.86) * level, decay: (p === 0 ? 0.24 : 0.17) * level });
	}
	for (const p of o.backbeat ?? []) {
		// The clap sits a few milliseconds behind the snare, so the two read as a flam, not a blur.
		if (within(p, swung(bar, p), o)) {
			snare(tick(bar, p, 3), vel(p === 12 ? 1 : 0.94));
			clap(tick(bar, p, 9), vel(0.8));
		}
	}
	for (const p of o.ghosts ?? []) if (within(p, swung(bar, p), o)) snare(tick(bar, p, 3), vel(0.3));
	const open = o.open ?? [];
	for (let p = 0; p < 16; p++) {
		// An open hat rings for two sixteenths: the closed hat after it is left out.
		if (open.includes(p - 1)) continue;
		const t = tick(bar, p, -1);
		if (!within(p, t, o)) continue;
		const v = open.includes(p) ? 0.7 : (HAT[p] as number);
		hats.push({ t, v: vel(v) * level, decay: open.includes(p) ? 0.1 : 0.013 + 0.008 * v });
	}
};

const synthBar = (
	into: Note[],
	bar: number,
	steps: Step[],
	o: Range & { lateMs: number; v?: number; bright?: number; pan?: number; without?: number },
) => {
	for (const s of steps) {
		if (s.p === o.without) continue;
		const t = tick(bar, s.p, o.lateMs);
		if (!within(s.p, t, o)) continue;
		into.push({
			t,
			dur: Math.min(s.l * s16, (o.until ?? Number.POSITIVE_INFINITY) - t),
			midi: s.m,
			vel: vel((s.acc ? 1 : 0.88) * (o.v ?? 1)),
			slide: s.slide,
			accent: s.acc,
			bright: o.bright,
			pan: o.pan,
		});
	}
};
const bassBar = (
	bar: number,
	riff: Step[],
	o: Range & { v?: number; bright?: number; without?: number } = {},
) => synthBar(bassNotes, bar, riff, { ...o, lateMs: 2 });
const leadBar = (bar: number, motif: Step[], pan: number, o: Range = {}) =>
	synthBar(leadNotes, bar, motif, { ...o, lateMs: 4, pan });

// The arrangement, by the beat a bar starts on.

// 0 to 2.6 s: half the kit and the riff with the filter nearly closed. The bar is cut at `full`,
// a sixteenth before it would end, and the downbeat it was heading for never comes.
drumBar(-46, { kicks: [], from: 10, level: 0.5 });
bassBar(-46, RIFF_A, { from: 10, v: 0.5, bright: 0.2 });
drumBar(-42, { kicks: [0, 3, 10], level: 0.5, until: FULL });
bassBar(-42, RIFF_A, { v: 0.6, bright: 0.3, until: FULL });

// `full` to `floppy`: the hat stuck in a loop three sixteenths long, which never lines up with
// the bar; for one beat it tightens to two sixteenths, and the beat before `floppy` stays empty.
for (let p = 0; p < 28; ) {
	const cell = p < 24 ? 3 : 2;
	hats.push({ t: tick(-38, p, -1), v: vel(1), decay: 0.02 });
	hats.push({ t: tick(-38, p + 1, -1), v: vel(0.55), decay: 0.015 });
	if (cell === 3) hats.push({ t: tick(-38, p + 1.5, -1), v: vel(0.38), decay: 0.013 });
	p += cell;
}
// The held note: A flat, a semitone above the root, its pulse narrowing until it is a thread.
// It gives way to G in the last half beat, so the riff lands on a note already resolved.
{
	const s0 = sample(FULL);
	const s1 = sample(FLOPPY);
	const bend = sample(g.at(-30.5));
	const fall = 1 - Math.exp(-1 / (0.05 * SR));
	const lp = ladder();
	let ph = 0;
	let pitch = 68;
	const relLen = Math.round(0.02 * SR);
	for (let n = s0; n < s1 + relLen; n++) {
		const u = Math.min(1, (n - s0) / (s1 - s0));
		if (n >= bend) pitch += (67 - pitch) * fall;
		const dt = mtof(pitch) / SR;
		ph += dt;
		if (ph >= 1) ph -= 1;
		// It swells in over half a second and stays well under the groove: a tension, not a sound.
		const env = Math.min(1, (n - s0) / (0.5 * SR)) * (n < s1 ? 1 : 1 - (n - s1) / relLen);
		put(heldBus, n, lp(pulse(ph, dt, 0.5 - 0.43 * u) * 0.7, 1500, 0.4) * env * 0.2);
	}
}

// `floppy`: everything at once, with a clap on the downbeat this one time: a kick alone is all
// bottom, and a small speaker would hear the release a beat late, on the first snare. The two
// copies reaching the slot get a tom each, on the sixteenth nearest to them (both within a frame).
kicks.push({ t: FLOPPY, v: 1.12, decay: 0.3 });
clap(FLOPPY, 0.9);
drumBar(-30, { kicks: KICK_A.slice(1), backbeat: BACKBEAT });
bassBar(-30, RIFF_A);
tom(tick(-30, 9), 0.6, 104, -0.35);
drumBar(-26, { kicks: KICK_B, backbeat: BACKBEAT, ghosts: [15], open: [14] });
bassBar(-26, RIFF_B);
tom(tick(-26, 4), 0.55, 148, 0.35);
drumBar(-22, { kicks: KICK_A, backbeat: BACKBEAT, open: [6] });
bassBar(-22, RIFF_A);

// `drop` and `arrive`: the bar opens on a kick and nothing else, so the 0.6 s between the blip
// on the left and its answer on the right is heard as a wait. The groove is back on beat three.
kicks.push({ t: DROP, v: 1.1, decay: 0.22 });
leadNotes.push({ t: DROP, dur: 0.11, midi: D5, vel: 1.05, chirp: -7, pan: -0.8, accent: true });
leadNotes.push({ t: ARRIVE, dur: 0.11, midi: G5, vel: 1.05, chirp: -7, pan: 0.8, accent: true });
drumBar(-18, { kicks: [8, 10, 13], backbeat: [12], open: [14], from: 6 });
bassBar(-18, RIFF_B, { from: 6 });

// The price and the orange: the lead answers the bass in every bar, question on the left and
// answer on the right, and the stabs come in. No cut gets a sound of its own.
drumBar(-14, { kicks: KICK_A, backbeat: BACKBEAT, open: [6] });
bassBar(-14, RIFF_A, { without: 11, v: 1.15 });
leadBar(-14, LEAD_Q, -0.4);
drumBar(-10, { kicks: KICK_B, backbeat: BACKBEAT, ghosts: [15], open: [14] });
bassBar(-10, RIFF_B);
leadBar(-10, LEAD_A, 0.4);
stab(tick(-10, 2, 1), 0.6 * s16, GM7, vel(0.8));
stab(tick(-10, 5, 1), 0.5 * s16, GM7, vel(0.55));
drumBar(-6, { kicks: KICK_A, backbeat: BACKBEAT, open: [6, 14] });
bassBar(-6, RIFF_A, { without: 11, v: 1.15 });
leadBar(-6, LEAD_Q, -0.4);
stab(tick(-6, 2, 1), 0.6 * s16, GM7, vel(0.85));
stab(tick(-6, 5, 1), 0.5 * s16, F_OVER_G, vel(0.6));
stab(tick(-6, 8, 1), 0.6 * s16, GM7, vel(0.75));

// The half bar before `led`: one beat of groove, then a fill of snare and toms while the bass
// walks up to D and the lead to F; the last sixteenth stays empty.
drumBar(-2, { kicks: [0, 3], to: 4 });
// The fill leads into the end card without topping the groove.
snare(tick(-2, 4, 3), vel(0.75));
clap(tick(-2, 4, 9), vel(0.6));
tom(tick(-2, 5), vel(0.55), 148, 0.35);
tom(tick(-2, 6), vel(0.62), 104, -0.35);
snare(tick(-2, 6, 3), vel(0.45));
bassBar(-2, [
	{ p: 0, m: G2, l: 1.5, acc: true },
	{ p: 3, m: G2, l: 0.8 },
	{ p: 4, m: BB2, l: 0.9 },
	{ p: 5, m: C3, l: 0.9, slide: true },
	{ p: 6, m: D3, l: 1.4, slide: true },
]);
leadBar(
	-2,
	[
		{ p: 4, m: D5, l: 0.8 },
		{ p: 5, m: F5, l: 1.5, slide: true },
	],
	0,
);

// `led`: the kick, a Gm7 stab with the G the lead was climbing to on top, and the bass on the
// root. Nothing starts after this.
kicks.push({ t: LED, v: 1, decay: 0.28 });
stab(LED, 0.17, [55, 62, 65, 70, G5], 1);
// The filter closes over the tail, slowly enough for the note to be heard going.
bassNotes.push({
	t: LED,
	dur: 3.3,
	midi: G2,
	vel: 0.85,
	accent: true,
	decay: 0.75,
	close: 0.7,
});

renderKicks();
renderHats();
mono(bassBus, bassNotes, BASS);
mono(leadBus, leadNotes, LEAD);
// The lead's slapback: one echo, darker, on the side the note was played.
{
	const d = sample(0.092);
	for (const ch of [leadBus.l, leadBus.r]) {
		const dry = ch.slice();
		const lp = biquad("lp", 2800);
		for (let n = d; n < N; n++) ch[n] = (ch[n] as number) + run(lp, dry[n - d] as number) * 0.28;
	}
}

// The bass steps back a little under each kick: they share the bottom octave.
const pump = duckCurve(
	kicks.map((k) => k.t),
	0.3,
	0.06,
);
const m = mix([
	// Levels by role: kick and bass carry the groove, snare and clap sit about 4 dB behind them,
	// the hats are heard as a sheen, the lead answers rather than leads.
	{ bus: kickBus, gain: 0.62 },
	{ bus: drums, gain: 0.82 },
	{ bus: hatBus, gain: 0.55 },
	{ bus: bassBus, gain: 1.25, duck: pump },
	{ bus: leadBus, gain: 0.78 },
	{ bus: heldBus, gain: 0.8 },
	{ bus: stabBus, gain: 0.9 },
]);
const out = master(m.l, m.r, {
	eq: [
		["lshelf", 80, 0.7, -1.5],
		["peak", 3000, 0.8, 1.5],
	],
	ratio: 1.6,
	fadeStart: N / SR - 1.2,
	// The limiter works on samples: the margin keeps the true peak under -1 dBTP.
	ceilingDb: -1.7,
});
const peak = writeWav(OUT, out.l, out.r, rng);

const onGrid = (t: number) => ((t - LED) / g.beat).toFixed(3);
console.log(`wrote ${OUT}`);
console.log(`tempo ${g.bpm.toFixed(2)} BPM, swing ${Math.round(SWING * 100)}%, G minor`);
console.log(
	`beats from led: full ${onGrid(FULL)}, floppy ${onGrid(FLOPPY)}, lands ${MOMENTS.lands.map((f) => onGrid(seconds(f))).join(" ")}, drop ${onGrid(DROP)}, arrive ${onGrid(ARRIVE)}, cuts ${MOMENTS.cuts.map((f) => onGrid(seconds(f))).join(" ")}`,
);
console.log(
	`integrated ${out.lufs.toFixed(2)} LUFS (internal meter), sample peak ${peak.toFixed(2)} dBFS`,
);
