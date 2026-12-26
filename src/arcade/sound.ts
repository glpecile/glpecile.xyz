const key = "tab-muted";

const read = () => {
	try {
		return localStorage.getItem(key) !== null;
	} catch {
		return false;
	}
};

let context: AudioContext | undefined;
let muted = false;
let room: { gain: GainNode; timer: number } | undefined;

function audio() {
	muted = read();
	if (muted) return;
	context ??= new AudioContext();
	if (context.state === "suspended") void context.resume();
	return context;
}

// Effect levels target the loudest 100 ms of Wiz’s strong bubble cues (about -24 dBFS RMS).
type Note = {
	from: number;
	to?: number;
	at?: number;
	length: number;
	gain: number;
	type?: OscillatorType;
};

function notes(list: Note[], out?: AudioNode) {
	const ctx = audio();
	if (!ctx) return;
	for (const { from, to = from, at = 0, length, gain, type = "sine" } of list) {
		const start = ctx.currentTime + at;
		const osc = ctx.createOscillator();
		const level = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(from, start);
		osc.frequency.exponentialRampToValueAtTime(to, start + length);
		level.gain.setValueAtTime(0.0001, start);
		level.gain.exponentialRampToValueAtTime(gain, start + 0.004);
		level.gain.exponentialRampToValueAtTime(0.0001, start + length);
		osc.connect(level).connect(out ?? ctx.destination);
		osc.start(start);
		osc.stop(start + length + 0.02);
	}
}

export const isMuted = read;

export function toggleMuted() {
	const next = !read();
	try {
		if (next) localStorage.setItem(key, "1");
		else localStorage.removeItem(key);
	} catch {}
	muted = next;
	if (next) hush();
	return next;
}

/** A metal token: bright partials that do not line up, then the rattle inside. */
export const coin = () =>
	notes([
		{ from: 3120, length: 0.22, gain: 0.165 },
		{ from: 4710, length: 0.16, gain: 0.09 },
		{ from: 2380, at: 0.09, length: 0.2, gain: 0.165 },
		{ from: 1890, at: 0.19, length: 0.09, gain: 0.105, type: "triangle" },
		{ from: 1420, at: 0.27, length: 0.08, gain: 0.09, type: "triangle" },
	]);

export const step = () =>
	notes([
		{ from: 190, to: 70, length: 0.105, gain: 0.31 },
		{ from: 170, to: 60, at: 0.2, length: 0.105, gain: 0.25 },
	]);

export const powerOn = () =>
	notes([
		{ from: 60, to: 95, length: 0.18, gain: 0.27, type: "triangle" },
		{ from: 500, to: 7800, at: 0.03, length: 0.35, gain: 0.055 },
	]);

export const powerOff = () =>
	notes([
		{ from: 6200, to: 180, length: 0.22, gain: 0.08 },
		{ from: 90, to: 45, length: 0.14, gain: 0.31, type: "triangle" },
	]);

const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319];

/** Other machines, far away: short tunes behind a low-pass filter. */
export function murmur() {
	const ctx = audio();
	if (!ctx || room) return;
	const gain = ctx.createGain();
	gain.gain.setValueAtTime(0, ctx.currentTime);
	gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
	const filter = ctx.createBiquadFilter();
	filter.type = "lowpass";
	filter.frequency.value = 850;
	filter.connect(gain).connect(ctx.destination);
	const phrase = () => {
		if (!room) return;
		if (!document.hidden) {
			const pan = ctx.createStereoPanner();
			pan.pan.value = Math.random() * 1.8 - 0.9;
			pan.connect(filter);
			const beat = 0.07 + Math.random() * 0.06;
			const root = Math.floor(Math.random() * 4);
			notes(
				Array.from({ length: 3 + Math.floor(Math.random() * 5) }, (_, i) => ({
					from: scale[root + Math.floor(Math.random() * 5)],
					at: i * beat,
					length: beat * 1.2,
					gain: 0.15,
					type: "square" as const,
				})),
				pan,
			);
		}
		room.timer = window.setTimeout(phrase, 700 + Math.random() * 2400);
	};
	room = { gain, timer: window.setTimeout(phrase, 300) };
}

export function hush() {
	if (!room || !context) return;
	clearTimeout(room.timer);
	const { gain } = room;
	room = undefined;
	gain.gain.cancelScheduledValues(context.currentTime);
	gain.gain.setTargetAtTime(0, context.currentTime, 0.12);
	setTimeout(() => gain.disconnect(), 800);
}
