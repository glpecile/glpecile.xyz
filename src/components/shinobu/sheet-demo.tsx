import { useCallback, useRef, useState, type PointerEvent } from "react";

import { curves, type Curve } from "@/lib/rubber-band";

import { DemoFrame, PlayButton, reducedMotion } from "./demo-frame";
import { LogSheetBody, Phone, STAGE, TapRing, UpNext } from "./phone";

// A phone at half size: 1 px here is 2 pt on the device.
const PT = 2;
const SHEET = 322;
// Points free above the sheet's detent.
const ROOM = (STAGE - SHEET) * PT;
// Sheet background below the stage, so a lift never opens a gap.
const FILL = 240;
const HIDDEN = SHEET + 24;
const SLOP = 4;
const SCENE_MS = 2600;
// Where the scripted finger lands: on the sheet's handle.
const TOUCH_Y = STAGE - SHEET + 20;

const ease = {
	back: "transform 500ms cubic-bezier(0.32, 0.72, 0, 1)",
	away: "transform 300ms cubic-bezier(0.23, 1, 0.32, 1)",
};

type Settle = keyof typeof ease | null;

// Each version plays the gesture that shows it best. `dy` is the finger's
// offset from where it landed, in px; `at` is ms into the scene.
const scripts: Record<
	Curve["id"],
	{ title: string; keys: { at: number; dy: number }[] }
> = {
	clamp: {
		title: "Pull up, then flick down. It ignores the whole drag.",
		keys: [
			{ at: 450, dy: 0 },
			{ at: 1100, dy: -100 },
			{ at: 1300, dy: -100 },
			{ at: 1420, dy: 60 },
		],
	},
	linear: {
		title: "Half of every pixel, forever.",
		keys: [
			{ at: 450, dy: 0 },
			{ at: 1100, dy: -100 },
			{ at: 1300, dy: -100 },
			{ at: 1420, dy: 60 },
		],
	},
	room: {
		title:
			"It stretches only after a dip down, and too far. A flick snaps back.",
		keys: [
			{ at: 450, dy: 0 },
			{ at: 630, dy: 22 },
			{ at: 1200, dy: -100 },
			{ at: 1400, dy: -100 },
			{ at: 1520, dy: -20 },
		],
	},
	native: {
		title: "It stretches from rest, stiffly. A flick down closes it.",
		keys: [
			{ at: 450, dy: 0 },
			{ at: 1100, dy: -100 },
			{ at: 1300, dy: -100 },
			{ at: 1420, dy: 60 },
		],
	},
};

const easeInOut = (p: number) =>
	p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;

// The scripted finger's offset at `t`, or null when it is off the screen.
function fingerAt(keys: { at: number; dy: number }[], t: number) {
	if (t < keys[0].at || t > keys[keys.length - 1].at) return null;
	const i = keys.findIndex((key) => key.at >= t);
	if (i <= 0) return keys[0].dy;
	const a = keys[i - 1];
	const b = keys[i];
	return a.dy + (b.dy - a.dy) * easeInOut((t - a.at) / (b.at - a.at));
}

type Gesture = {
	startY: number;
	startRaw: number;
	decided: boolean;
	dead: boolean;
	samples: { y: number; t: number }[];
	// Raw finger offset from the detent, in px. Negative is up.
	raw: number;
};

const toY = (curve: Curve, raw: number) =>
	raw >= 0 ? raw : -curve.lift(-raw * PT, ROOM) / PT;

const press = (y: number, t: number, startRaw: number): Gesture => ({
	startY: y,
	startRaw,
	decided: false,
	dead: false,
	samples: [{ y, t }],
	raw: startRaw,
});

// Moves the gesture to `y`. Returns how far the finger is above the detent, in pt.
function follow(g: Gesture, curve: Curve, y: number, t: number) {
	const dy = y - g.startY;
	if (!g.decided && Math.abs(dy) > SLOP) {
		g.decided = true;
		// Before 1.2, a drag that started upward at rest was refused whole.
		g.dead =
			(curve.id === "clamp" || curve.id === "room") &&
			dy < 0 &&
			g.startRaw === 0;
	}
	const next = g.startRaw + dy;
	if (!g.dead) {
		g.samples = [...g.samples.filter((s) => t - s.t < 100), { y, t }];
		g.raw = curve.id === "clamp" ? Math.max(0, next) : next;
	}
	return Math.round(Math.max(0, -next) * PT);
}

// Where a release at `y` sends the sheet, or null for a refused drag.
function release(g: Gesture, curve: Curve, y: number, t: number) {
	if (g.dead) return null;
	const first = g.samples[0];
	const dt = t - first.t;
	// px per ms, positive is down.
	const velocity = dt > 0 ? (y - first.y) / dt : 0;
	const at = toY(curve, g.raw);
	// The fix: resolve a release above the detent as if from the detent.
	const from = Math.max(at, 0);
	const snapsBack = curve.id === "room" && at < 0;
	const away =
		!snapsBack && velocity > -0.05 && (velocity > 0.4 || from > SHEET * 0.25);
	return away ? "away" : "back";
}

type View = {
	setRaw: (raw: number) => void;
	setSettle: (settle: Settle) => void;
	setOpen: (open: boolean) => void;
	setFinger: (finger: number) => void;
	setTouch: (touch: number | null) => void;
	setScene: (scene: number) => void;
	setRound: (bump: (round: number) => number) => void;
};

function moveTo(view: View, raw: number, how: keyof typeof ease) {
	view.setSettle(reducedMotion() ? null : how);
	view.setRaw(raw);
}

function settle(view: View, where: "away" | "back" | null) {
	if (where === "away") {
		view.setOpen(false);
		moveTo(view, HIDDEN, "away");
	} else if (where === "back") {
		moveTo(view, 0, "back");
	}
}

function reopen(view: View) {
	view.setOpen(true);
	moveTo(view, 0, "back");
}

type Clock = {
	frame: number;
	last: number;
	elapsed: number;
	held: boolean;
	scene: number;
	gesture: Gesture | null;
};

// Plays the scripts, one scene after another, one frame at a time.
function run(clock: Clock, options: Curve[], view: View) {
	clock.last = 0;
	const tick = (now: number) => {
		if (clock.last && !clock.held) clock.elapsed += now - clock.last;
		clock.last = now;
		const curve = options[clock.scene];
		const { keys } = scripts[curve.id];
		const t = clock.elapsed;
		if (t >= SCENE_MS) {
			clock.scene = (clock.scene + 1) % options.length;
			clock.elapsed = 0;
			view.setScene(clock.scene);
			view.setRound((round) => round + 1);
			reopen(view);
		} else {
			const dy = fingerAt(keys, t);
			if (dy != null) {
				const y = TOUCH_Y + dy;
				if (!clock.gesture) {
					clock.gesture = press(y, t, 0);
					view.setSettle(null);
				}
				view.setFinger(follow(clock.gesture, curve, y, t));
				view.setRaw(clock.gesture.raw);
				view.setTouch(y);
			} else if (clock.gesture) {
				const g = clock.gesture;
				const y = TOUCH_Y + keys[keys.length - 1].dy;
				clock.gesture = null;
				view.setTouch(null);
				view.setFinger(0);
				settle(view, release(g, curve, y, keys[keys.length - 1].at));
			}
		}
		clock.frame = requestAnimationFrame(tick);
	};
	clock.frame = requestAnimationFrame(tick);
}

function halt(clock: Clock) {
	cancelAnimationFrame(clock.frame);
	clock.gesture = null;
}

type SheetDemoProps = {
	label: string;
	modes: Curve["id"][];
};

export function SheetDemo({ label, modes }: SheetDemoProps) {
	const options = curves.filter((curve) => modes.includes(curve.id));
	const [scene, setScene] = useState(0);
	const [round, setRound] = useState(0);
	const [playing, setPlaying] = useState(() => !reducedMotion());
	const [raw, setRaw] = useState(0);
	const [settleHow, setSettle] = useState<Settle>(null);
	const [open, setOpen] = useState(true);
	// How far the finger went above the detent, in pt.
	const [finger, setFinger] = useState(0);
	// The scripted finger's position on the stage, in px.
	const [touch, setTouch] = useState<number | null>(null);
	const clock = useRef<Clock>({
		frame: 0,
		last: 0,
		elapsed: 0,
		held: false,
		scene: 0,
		gesture: null,
	});
	const user = useRef<Gesture | null>(null);
	const view: View = {
		setRaw,
		setSettle,
		setOpen,
		setFinger,
		setTouch,
		setScene,
		setRound,
	};
	const curve = options[scene] ?? options[0];
	const y = toY(curve, raw);

	// The frame clock is the one outside system here: start it when the demo
	// mounts, stop it when it unmounts.
	const mount = useCallback(
		(node: HTMLDivElement | null) => {
			if (!node || reducedMotion()) return;
			const ids = node.dataset.modes?.split(",") ?? [];
			const list = curves.filter((c) => ids.includes(c.id));
			run(clock.current, list, {
				setRaw,
				setSettle,
				setOpen,
				setFinger,
				setTouch,
				setScene,
				setRound,
			});
			return () => halt(clock.current);
		},
		[setRaw, setSettle, setOpen, setFinger, setTouch, setScene, setRound],
	);

	function pause() {
		halt(clock.current);
		setPlaying(false);
		setTouch(null);
	}

	function toggle() {
		if (playing) {
			pause();
			return;
		}
		clock.current.scene = scene;
		clock.current.elapsed = 0;
		reopen(view);
		run(clock.current, options, view);
		setPlaying(true);
		setRound(round + 1);
	}

	function onPointerDown(event: PointerEvent<HTMLDivElement>) {
		if (!open || event.button !== 0) return;
		if (playing) pause();
		event.currentTarget.setPointerCapture(event.pointerId);
		// Grabbed mid-spring: start from where the sheet is, not where it goes.
		const visible = new DOMMatrixReadOnly(
			getComputedStyle(event.currentTarget).transform,
		).m42;
		const startRaw =
			visible >= 0 ? visible : -curve.unlift(-visible * PT, ROOM) / PT;
		user.current = press(event.clientY, event.timeStamp, startRaw);
		setSettle(null);
		setRaw(startRaw);
	}

	function onPointerMove(event: PointerEvent<HTMLDivElement>) {
		const g = user.current;
		if (!g) return;
		setFinger(follow(g, curve, event.clientY, event.timeStamp));
		setRaw(g.raw);
	}

	function onPointerUp(event: PointerEvent<HTMLDivElement>) {
		const g = user.current;
		user.current = null;
		setFinger(0);
		if (g) settle(view, release(g, curve, event.clientY, event.timeStamp));
	}

	const lift = Math.round(Math.max(0, -y) * PT);

	return (
		<DemoFrame label={label}>
			<div
				ref={mount}
				data-modes={modes.join(",")}
				onPointerEnter={(event) => {
					if (event.pointerType === "mouse") clock.current.held = true;
				}}
				onPointerLeave={() => {
					clock.current.held = false;
				}}
				className="grid gap-3 p-4"
			>
				<div className="flex items-start justify-between gap-3">
					<div
						key={scene}
						className="grid gap-0.5 motion-reduce:animate-none!"
						style={{ animation: "demo-enter 250ms ease-out both" }}
					>
						<span className="font-mono text-xs text-tone-soft">
							{curve.label}
						</span>
						<span className="text-tone-strong">{scripts[curve.id].title}</span>
					</div>
					<PlayButton
						playing={playing}
						onToggle={toggle}
						step={round}
						ms={SCENE_MS}
					/>
				</div>
				<Phone>
					<UpNext />
					<div
						className={`absolute inset-0 bg-black/40 transition-opacity duration-300 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
					/>
					{!open && (
						<button
							type="button"
							onClick={() => reopen(view)}
							className="absolute inset-x-6 bottom-6 rounded-full border border-border bg-card py-2 font-mono text-xs text-tone-mid transition-[scale,color] duration-150 ease-(--ease-reveal) hover:text-tone-strong active:scale-[0.97]"
						>
							open the sheet again
						</button>
					)}
					<div
						onPointerDown={onPointerDown}
						onPointerMove={onPointerMove}
						onPointerUp={onPointerUp}
						onPointerCancel={onPointerUp}
						className="absolute inset-x-0 cursor-grab touch-none rounded-t-[1.25rem] border border-b-0 border-border bg-card px-4 pt-2 active:cursor-grabbing"
						style={{
							bottom: -FILL,
							height: SHEET + FILL,
							transform: `translateY(${y}px)`,
							transition: settleHow ? ease[settleHow] : "none",
						}}
					>
						<LogSheetBody />
					</div>
					{touch != null && (
						<span
							className="pointer-events-none absolute left-1/2 -mt-4 -ml-4 size-8 rounded-full border border-tone-strong/40 bg-tone-strong/20 motion-reduce:hidden"
							style={{ top: touch }}
						>
							<TapRing />
						</span>
					)}
				</Phone>
				<p className="m-0 text-center font-mono text-xs text-tone-soft tabular-nums">
					finger {finger} pt past the top · sheet up {lift} pt
				</p>
			</div>
		</DemoFrame>
	);
}
