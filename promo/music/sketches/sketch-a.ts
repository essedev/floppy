/**
 * Sketch A, "drive": the teaser's music played by the disk drive itself, the old trick of making
 * floppy drives sing with their stepper motors. Two drives buzz a riff in D Dorian in 5/4 at
 * 102.3 BPM (sixteenths swung at 57%), head-seek ticks, a latch clack and a relay clunk are the
 * percussion, the spindle motor is the drone and one sine sub gives it weight.
 * Accents: `full` (the riff reaches for its top note and grinds flat, the motor droops), `floppy`
 * (the motor spins up, the riff starts with the sub), `drop` and `arrive` (one drive note with its
 * click on the left, the same a fifth up on the right), `led` (both drives in unison, then the
 * motor spins down).
 * Run: node promo/music/sketches/sketch-a.ts
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	biquad,
	blep,
	bus,
	duckCurve,
	edge,
	grid,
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
	writeWav,
} from "../dsp.ts";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "sketch-a.wav");
const rng = makeRng(0xf10bb7);

const FULL = seconds(MOMENTS.full);
const FLOPPY = seconds(MOMENTS.floppy);
const DROP = seconds(MOMENTS.drop);
const ARRIVE = seconds(MOMENTS.arrive);
const LED = seconds(MOMENTS.led);

// Fifteen beats between the drop and the end card's LED (beat 0) put the faceplate exactly on
// beat -25: five bars of 5/4 with `floppy`, `drop` and `led` each on a downbeat.
const g = grid(DROP, LED, 15);
const BAR = 5;
const FIRST = -5 * BAR;
const s16 = g.beat / 4;
const SWING = 0.57;
/** Time of sixteenth `p` counted from `beat`, swung, plus a human offset (ms sd) and a lean. */
const pos = (beat: number, p: number, sdMs = 0, lateMs = 0) =>
	g.at(beat) +
	p * s16 +
	(Math.abs(p % 2) === 1 ? (SWING - 0.5) * 2 * s16 : 0) +
	(rng.gauss() * sdMs + lateMs) / 1000;
const vel = (base: number, spread = 0.1) => Math.max(0.05, base * (1 + rng.gauss() * spread));

const drives = bus();
const perc = bus();
const sub = bus();
const motor = bus();
const send = bus();
const clunks: number[] = [];

// A drive is a chassis: its own resonances, pulse width, tuning and side of the room.
type Drive = { pan: number; body: number; nasal: number; duty: number; cents: number };
const LEFT: Drive = { pan: -0.42, body: 540, nasal: 1320, duty: 0.24, cents: -3 };
const RIGHT: Drive = { pan: 0.42, body: 610, nasal: 1480, duty: 0.3, cents: 4 };
// Until the second drive joins, the first sits nearer the middle.
const ALONE: Drive = { ...LEFT, pan: -0.2 };

type Touch = { pan?: number; scoop?: number; sag?: number; grind?: number };

// One note of a stepper motor: a narrow band-limited pulse (one impact per step) with a quieter
// pulse an octave below (the head reverses every step), a burst of noise on each step, through
// the chassis resonances and a low-pass. `grind` chops and roughens it, `sag` lets the pitch fall.
const step = (d: Drive, t: number, dur: number, midi: number, v: number, o: Touch = {}) => {
	const s0 = sample(t);
	const rel = 0.014;
	const len = Math.round((dur + rel) * SR);
	const pan = o.pan ?? d.pan;
	const scoop = o.scoop ?? 0.9;
	const sag = o.sag ?? 0;
	const grind = o.grind ?? 0;
	const tune = midi + (d.cents + rng.gauss() * 3) / 100;
	const hp = biquad("hp", 95, 0.7);
	const body = biquad("peak", d.body, 2, 5);
	const nasal = biquad("peak", d.nasal, 2.8, 9);
	const lp1 = biquad("lp", 4200, 0.75);
	const lp2 = biquad("lp", 5200, 0.7);
	const rattle = biquad("bp", 2100, 2);
	const tok = biquad("bp", 2700, 3);
	const chop = 24 + rng.next() * 8;
	let p = rng.next();
	let p2 = rng.next();
	let wander = 0;
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		wander += (rng.noise() - wander) * 0.004;
		const m =
			tune -
			scoop * Math.exp(-x / 0.011) -
			sag * Math.min(1, x / dur) ** 1.6 +
			grind * wander * 12;
		const dt = mtof(m) / SR;
		p += dt;
		if (p >= 1) p -= 1;
		p2 += dt / 2;
		if (p2 >= 1) p2 -= 1;
		const pulse =
			(p < d.duty ? 1 : -1) + blep(p, dt) - blep((p + 1 - d.duty) % 1, dt) - (2 * d.duty - 1);
		const half = (p2 < 0.5 ? 1 : -1) + blep(p2, dt / 2) - blep((p2 + 0.5) % 1, dt / 2);
		const impact = p < 0.07 ? rng.noise() : 0;
		let s = pulse * 0.5 + half * 0.13 + run(rattle, impact) * (0.35 + 1.2 * grind);
		if (grind > 0) s *= 1 - grind * 0.55 * (0.5 + 0.5 * Math.sin(2 * Math.PI * chop * x));
		s = run(lp2, run(lp1, Math.tanh(run(nasal, run(body, run(hp, s))) * 0.9)));
		const env =
			Math.min(1, x / 0.0015) *
			(1 - 0.18 * Math.min(1, x / 0.25)) *
			(x < dur ? 1 : Math.max(0, 1 - (x - dur) / rel));
		const click = run(tok, i < 30 ? rng.noise() : 0) * Math.exp(-x / 0.0018);
		const out = (s * env * 0.3 + click * 0.28) * v * edge(i, len, 8, 96);
		put(drives, s0 + i, out, pan);
		put(send, s0 + i, out * 0.12, pan);
	}
};

// Mechanical percussion: a few damped modes struck by a short burst of filtered noise.
const struck = (
	t: number,
	v: number,
	pan: number,
	modes: Array<[number, number, number]>,
	noiseHz: number,
	noiseDecay: number,
	wet = 0.15,
) => {
	const s0 = sample(t);
	const len = Math.round(0.13 * SR);
	const bp = biquad("bp", noiseHz, 1.4);
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		let s = run(bp, rng.noise()) * Math.exp(-x / noiseDecay) * 0.6;
		for (const [f, a, d] of modes) s += Math.sin(2 * Math.PI * f * x) * a * Math.exp(-x / d);
		s *= 0.4 * v * edge(i, len, 4, 400);
		put(perc, s0 + i, s, pan);
		put(send, s0 + i, s * wet, pan);
	}
};
/** The head-load latch, where a snare would be. */
const clack = (t: number, v: number, pan = 0.1) =>
	struck(
		t,
		v,
		pan,
		[
			[1900, 0.5, 0.008],
			[860, 0.6, 0.016],
			[3100, 0.22, 0.005],
		],
		2600,
		0.004,
	);
/** The head knocking against its end stop: duller than the latch. */
const knock = (t: number, v: number, pan = -0.15) =>
	struck(
		t,
		v,
		pan,
		[
			[410, 0.8, 0.02],
			[1150, 0.4, 0.008],
		],
		1500,
		0.003,
		0.08,
	);
/** A disk seating in the slot. */
const seat = (t: number, v: number, pan = 0) =>
	struck(
		t,
		v,
		pan,
		[
			[620, 0.7, 0.028],
			[1400, 0.3, 0.012],
		],
		1200,
		0.008,
	);

// The relay, where a kick would be: a short thud with a contact click and a spring ringing on.
const clunk = (t: number, v = 1) => {
	clunks.push(t);
	const s0 = sample(t);
	const len = Math.round(0.2 * SR);
	const bp = biquad("bp", 900, 1.2);
	let ph = 0;
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		ph += (2 * Math.PI * (72 + 60 * Math.exp(-x / 0.02) + 180 * Math.exp(-x / 0.003))) / SR;
		const thud = Math.tanh(Math.sin(ph) * 1.8 * Math.exp(-x / 0.055));
		const contact = run(bp, rng.noise()) * Math.exp(-x / 0.004) * 0.6;
		const spring = Math.sin(2 * Math.PI * 330 * x) * Math.exp(-x / 0.025) * 0.22;
		put(perc, s0 + i, (thud + contact + spring) * 0.3 * v * edge(i, len, 4, 1200));
	}
};

// A head-seek tick: a few samples of noise through one narrow resonance.
const tick = (t: number, v: number, pan: number, hz: number) => {
	const s0 = sample(t);
	const len = Math.round(0.018 * SR);
	const bp = biquad("bp", hz, 5);
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		const s =
			run(bp, i < 20 ? rng.noise() : 0) * Math.exp(-x / 0.0035) * 2.2 +
			Math.sin(2 * Math.PI * hz * 0.31 * x) * Math.exp(-x / 0.004) * 0.16;
		put(perc, s0 + i, s * v * edge(i, len, 2, 100), pan);
	}
};
/** The head crossing several tracks at once: a ratchet of ticks, rising and getting louder. */
const seek = (from: number, to: number, count: number, v: number) => {
	for (let k = 0; k < count; k++) {
		const a = k / (count - 1);
		tick(
			from + (to - from) * (k / count) + (rng.gauss() * 1.5) / 1000,
			vel(v * (0.45 + 0.55 * a), 0.12),
			-0.4 + 0.8 * a,
			1700 * 2 ** (a * 0.9),
		);
	}
};

// Sine sub with a little second harmonic (so small speakers hear it) and glide between notes.
let lastSub = 38;
const subNote = (t: number, dur: number, midi: number, v = 1, decay = 0) => {
	const s0 = sample(t);
	const rel = 0.04;
	const len = Math.round((dur + rel) * SR);
	const from = lastSub;
	lastSub = midi;
	let ph = 0;
	for (let i = 0; i < len; i++) {
		const x = i / SR;
		ph += (2 * Math.PI * mtof(midi + (from - midi) * Math.exp(-x / 0.03))) / SR;
		const env =
			Math.min(1, x / 0.006) *
			(decay > 0 ? Math.exp(-x / decay) : 1) *
			(x < dur ? 1 : Math.max(0, 1 - (x - dur) / rel));
		const s = Math.tanh((Math.sin(ph) + 0.22 * Math.sin(2 * ph)) * 1.3);
		put(sub, s0 + i, s * 0.4 * env * v * edge(i, len, 48, 96));
	}
};

// The spindle motor, for the whole piece: harmonics of D2 with slow wow, the flutter of 300 rpm
// and bearing noise. It droops while the mechanism is stuck, spins up on `floppy` and coasts to a
// stop after `led`.
const DROOP_END = g.at(-27);
const SPIN_DOWN = LED + 0.55;
const stuck = (t: number) => {
	const k = Math.min(1, Math.max(0, (t - FULL) / (DROOP_END - FULL)));
	return k * k * (3 - 2 * k);
};
const motorSemis = (t: number) => {
	if (t < FLOPPY) return -4.5 * stuck(t);
	const up = Math.exp(-(t - FLOPPY) / 0.14);
	if (t < SPIN_DOWN) return -4.5 * up + 0.4 * Math.exp(-(t - FLOPPY) / 0.4) * (1 - up);
	return -16 * (1 - Math.exp(-(t - SPIN_DOWN) / 1.1));
};
const motorLevel = (t: number) => {
	if (t < FLOPPY) return Math.min(1, t / 0.7) ** 2 * (0.8 - 0.15 * stuck(t));
	// Spinning up it swells past its running level for a moment; once the last note has
	// sounded it is what is left, so it comes forward before coasting down.
	if (t < LED)
		return 1 + 1.2 * Math.exp(-(t - FLOPPY) / 0.35) - 1.55 * Math.exp(-(t - FLOPPY) / 0.1);
	const lift = 1 + 1.2 * (1 - Math.exp(-(t - LED) / 0.25));
	return t < SPIN_DOWN ? lift : lift * Math.exp(-(t - SPIN_DOWN) / 1.2);
};
{
	const HARMONICS = [0.45, 1, 0.6, 0.42, 0.25, 0.18, 0.08, 0.06, 0.1, 0, 0, 0.04];
	const [nl, nr] = [biquad("bp", 600, 0.7), biquad("bp", 600, 0.7)];
	let ph = 0;
	let rot = 0;
	let wow = 0;
	for (let n = 0; n < N; n++) {
		const t = n / SR;
		const droop = t < FLOPPY ? stuck(t) : 0;
		const speed = 2 ** (motorSemis(t) / 12);
		rot += (2 * Math.PI * 5 * speed) / SR;
		wow += (2 * Math.PI * 0.41 * (1 - 0.4 * droop)) / SR;
		const semis =
			motorSemis(t) + (0.1 + 0.35 * droop) * Math.sin(wow) + 0.03 * Math.sin(rot + 1.1);
		ph += (2 * Math.PI * mtof(38 + semis)) / SR;
		let tone = 0;
		for (const [k, a] of HARMONICS.entries()) if (a > 0) tone += Math.sin((k + 1) * ph) * a;
		const level = motorLevel(t);
		const turn = 1 + 0.08 * Math.sin(rot);
		motor.l[n] = (tone * 0.16 + run(nl, rng.noise()) * 0.09) * turn * level;
		motor.r[n] = (tone * 0.16 + run(nr, rng.noise()) * 0.09) * turn * level;
	}
}

// The riff, a bar of 5/4 in sixteenths: [position, length, MIDI note, accent]. A and B share
// their first three beats; the second drive fills the gaps and doubles the rest a third above.
type Line = Array<[number, number, number, number]>;
const HEAD: Line = [
	[0, 2, 50, 1],
	[3, 1, 50, 0.75],
	[4, 2, 53, 0.85],
	[6, 2, 55, 0.85],
	[9, 1.5, 57, 0.95],
];
const RIFF_A: Line = [
	...HEAD,
	[12, 2, 60, 1],
	[14, 1, 57, 0.8],
	[15, 1, 55, 0.75],
	[16, 2, 53, 0.85],
	[18, 2, 48, 0.8],
];
const RIFF_B: Line = [
	...HEAD,
	[12, 2, 62, 1],
	[14, 1, 60, 0.8],
	[15, 1, 57, 0.75],
	[16, 2, 59, 0.85],
	[18, 2, 55, 0.8],
];
const ANSWER_HEAD: Line = [
	[2, 1, 57, 0.6],
	[4, 2, 57, 0.8],
	[6, 2, 59, 0.8],
	[9, 1.5, 60, 0.9],
];
const ANSWER_A: Line = [
	...ANSWER_HEAD,
	[11, 1, 62, 0.6],
	[12, 2, 64, 0.95],
	[14, 1, 60, 0.75],
	[15, 1, 59, 0.7],
	[16, 2, 57, 0.8],
	[18, 2, 52, 0.75],
];
const ANSWER_B: Line = [
	...ANSWER_HEAD,
	[11, 1, 64, 0.6],
	[12, 2, 65, 0.95],
	[14, 1, 64, 0.75],
	[15, 1, 60, 0.7],
	[16, 2, 62, 0.8],
	[18, 2, 59, 0.75],
];
// The sub under each: [position, length, MIDI note]. A turns through C and F, B through G and A.
type Bass = Array<[number, number, number]>;
const SUB_HEAD: Bass = [
	[0, 5, 38],
	[9, 2, 38],
];
const SUB_A: Bass = [...SUB_HEAD, [12, 3.5, 36], [16, 2, 41], [18, 2, 36]];
const SUB_B: Bass = [...SUB_HEAD, [12, 3.5, 43], [16, 2, 43], [18, 2, 45]];

// Steppers are staccato: a note stops well before the next one.
const GATE = 0.7;
const play = (d: Drive, beat: number, line: Line, from: number, to: number, late = 0) => {
	for (const [p, l, m, a] of line) {
		if (p < from || p >= to) continue;
		step(d, pos(beat, p, 2.5, late), l * s16 * GATE, m, vel(a, 0.06));
	}
};
const tickHz = (beat: number, p: number) =>
	2300 * 2 ** (0.35 * Math.sin(p * 0.9 + beat)) + rng.next() * 200;

// Before the beat: the motor fades in, the head ticks faster as the wall fills, and the first
// drive tries the riff's opening, climbing towards the C it will not reach.
for (let p = 0; p < 16; p++) {
	if (rng.next() > 0.35 + 0.6 * (p / 15)) continue;
	tick(pos(-36, p, 4), vel(0.25 + 0.4 * (p / 15), 0.25), rng.next() - 0.5, tickHz(-36, p));
}
const OPENING: Line = [
	[-2, 1.5, 48, 0.6],
	...HEAD.slice(0, 4),
	[9, 1, 57, 0.9],
	[11, 1, 59, 0.95],
];
for (const [p, l, m, a] of OPENING)
	step(ALONE, pos(-35, p, 2.5), l * s16 * GATE, m, vel(0.8 * a, 0.06));

// `full`: the C grinds and falls flat. Each new attempt starts lower and weaker, the head knocks
// against its stop between them, and the last one dies under the drooping motor. Then only the
// motor until `floppy`. Attempts: [time, seconds, semitones flat, sag, velocity, grind].
const ATTEMPTS: Array<[number, number, number, number, number, number]> = [
	[FULL, 0.44, 0.2, 1.4, 0.95, 0.6],
	[g.at(-30.5), 0.3, 0.6, 1.8, 0.8, 0.75],
	[g.at(-29), 0.26, 1.1, 2.2, 0.65, 0.85],
	[g.at(-27.75), 0.55, 1.7, 5, 0.5, 1],
];
for (const [t, dur, flat, sag, v, grind] of ATTEMPTS)
	step(ALONE, t + (rng.gauss() * 3) / 1000, dur, 60 - flat, v, { scoop: 0.3, sag, grind });
for (const [b, v] of [
	[-31, 0.8],
	[-30.75, 0.6],
	[-29.75, 0.7],
	[-29.5, 0.5],
	[-28.25, 0.55],
] as const)
	knock(g.at(b) + (rng.gauss() * 4) / 1000, vel(v, 0.08));
// Three idle ticks, each later than the last, so the wait before `floppy` is not a dropout.
for (const [b, v] of [
	[-26.6, 0.3],
	[-26.15, 0.24],
	[-25.55, 0.18],
] as const)
	tick(g.at(b), v, 0.2, 1500);

// `floppy` to `led`, five bars. The first drive alone for two; the bar of the drop is the call
// and its answer; then both drives together.
for (let n = 0; n < 5; n++) {
	const beat = FIRST + n * BAR;
	const second = n % 2 === 1;
	const dropBar = n === 2;
	const lastBar = n === 4;
	// The beat before the drop and the first two of its bar stay almost empty, so the two notes
	// are heard on their own; the last beat before `led` is the run below.
	const from = dropBar ? 8 : 0;
	const to = n === 1 || lastBar ? 16 : 20;
	play(n < 2 ? ALONE : LEFT, beat, second ? RIFF_B : RIFF_A, from, to);
	if (n >= 2) play(RIGHT, beat, second ? ANSWER_B : ANSWER_A, from, to, 4);
	for (const [p, l, m] of second ? SUB_B : SUB_A) {
		if (p < (dropBar ? 12 : 0) || p >= to) continue;
		subNote(pos(beat, p, 1.5), l * s16 * 0.92, m, vel(p === 0 ? 1 : 0.85, 0.05));
	}
	if (!dropBar) clunk(g.at(beat), n === 0 ? 1.1 : vel(1, 0.04));
	if (!dropBar && rng.next() < 0.5) clunk(pos(beat, 10, 3), vel(0.45, 0.1));
	clunk(pos(beat, 12, 2), vel(0.85, 0.05));
	// The latch sits a little late, like a backbeat. In the first bar a disk seats in the slot
	// instead, on the frame each project's copy lands (41 ms before the beat, then off the grid).
	if (n === 0) {
		clack(g.at(beat), 0.6);
		for (const f of MOMENTS.lands) seat(seconds(f), 0.55, 0.15);
		clack(pos(beat, 16, 3, 6), vel(0.8, 0.06));
	} else {
		clack(pos(beat, 8, 3, 6), vel(0.9, 0.06));
		if (to > 16 || lastBar) clack(pos(beat, 16, 3, 6), vel(0.9, 0.06));
		if (to > 16 && rng.next() < 0.5) clack(pos(beat, 19, 4, 4), vel(0.3, 0.2), -0.2);
	}
	for (let p = 0; p < 20; p++) {
		const offbeat = p % 4 === 2;
		const quiet = (dropBar && p < 8) || (n === 1 && p >= 16);
		if (quiet && !offbeat) continue;
		if (lastBar && p >= 16) continue;
		if (n === 0 && p === 17) continue;
		const chance = (offbeat ? 1 : p % 2 === 1 ? 0.75 : 0.55) * (n === 0 ? 0.75 : 1);
		if (!offbeat && rng.next() > chance) continue;
		const accent = offbeat ? 0.85 : p % 2 === 1 ? 0.5 : 0.3;
		tick(
			pos(beat, p, 3.5),
			vel(accent * (quiet ? 0.4 : 1), 0.22),
			(p % 2 ? 0.45 : -0.45) + (rng.next() - 0.5) * 0.3,
			tickHz(beat, p),
		);
	}
	if (n === 0 || n === 3) seek(pos(beat, 18), g.at(beat + BAR) - 0.02, 5, 0.55);
}

// `drop` and `arrive`: the same sound twice, D on the left Mac and A on the right one.
const handOver = (d: Drive, t: number, midi: number, pan: number) => {
	clack(t, 0.9, pan);
	step(d, t, s16 * 2.6, midi, 1.05, { pan, scoop: 1.4 });
	subNote(t, s16 * 2.2, midi - 12, 0.8);
};
handOver(LEFT, DROP, 50, -0.8);
handOver(RIGHT, ARRIVE, 57, 0.8);

// The run into `led`: the first drive walks down to D while the second walks up to it.
for (const [k, [down, up]] of [
	[57, 43],
	[55, 45],
	[53, 47],
	[52, 48],
].entries()) {
	const v = 0.75 + 0.07 * k;
	step(LEFT, pos(-1, k, 2), s16 * 0.62, down as number, vel(v, 0.05));
	step(RIGHT, pos(-1, k, 2.5, 3), s16 * 0.62, up as number, vel(v * 0.9, 0.05));
	tick(pos(-1, k, 3), vel(0.4 + 0.12 * k, 0.15), k % 2 ? 0.4 : -0.4, tickHz(-1, k));
}

// `led`: both drives on the same D, the relay and the sub; after it nothing new plays.
clunk(LED, 1.15);
clack(LED, 0.8);
step(LEFT, LED, g.beat * 1.5, 50, 1.1, { scoop: 1.2 });
step(RIGHT, LED, g.beat * 1.5, 50, 1.05, { scoop: 1.2 });
subNote(LED, g.beat * 2.5, 38, 1, 0.6);

// A small, short room: the drives sit on a desk, not in a hall.
const room = reverb(send, 0.5, 0.5, 350, 4500);
const pump = duckCurve(clunks, 0.3, 0.07);
const m = mix([
	{ bus: drives, gain: 2 },
	{ bus: perc, gain: 1.5 },
	{ bus: sub, gain: 0.36, duck: pump, duckAmount: 1 },
	{ bus: motor, gain: 0.4, duck: pump, duckAmount: 0.5 },
	{ bus: room, gain: 5 },
]);
const out = master(m.l, m.r, {
	eq: [
		["lshelf", 90, 0.7, -2],
		["peak", 320, 0.9, -1],
		["hshelf", 7500, 0.7, -2],
	],
	ratio: 1.6,
	fadeStart: N / SR - 0.9,
});
const peak = writeWav(OUT, out.l, out.r, rng);

const beatOf = (t: number) => (t - LED) / g.beat;
const onGrid = (name: string, t: number) => {
	const b = beatOf(t);
	const near = Math.round(b * 4) / 4;
	const ms = Math.round((b - near) * g.beat * 1000) + 0;
	return `${name} ${t.toFixed(3)} s = beat ${b.toFixed(2)} (${ms} ms from sixteenth ${near + 0})`;
};
console.log(`wrote ${OUT}`);
console.log(`tempo ${g.bpm.toFixed(2)} BPM, 5/4, swing ${Math.round(SWING * 100)}%`);
for (const [name, t] of [
	["full", FULL],
	["floppy", FLOPPY],
	["drop", DROP],
	["arrive", ARRIVE],
	["led", LED],
	...MOMENTS.cuts.map((f, k) => [`cut ${k + 1}`, seconds(f)] as [string, number]),
] as Array<[string, number]>)
	console.log(onGrid(name, t));
console.log(
	`integrated ${out.lufs.toFixed(2)} LUFS (internal meter), sample peak ${peak.toFixed(2)} dBFS`,
);
