import { useRef, useState, type PointerEvent } from "react";

import { curves, type Curve } from "@/lib/rubber-band";

import { Choices, DemoFrame } from "./demo-frame";

// A phone at half size: 1 px here is 2 pt on the device.
const PT = 2;
const STAGE = 440;
const SHEET = 210;
// Points free above the sheet's detent.
const ROOM = (STAGE - SHEET) * PT;
// Sheet background below the stage, so a lift never opens a gap.
const FILL = 240;
const HIDDEN = SHEET + 24;
const SLOP = 4;

const ease = {
	back: "transform 500ms cubic-bezier(0.32, 0.72, 0, 1)",
	away: "transform 300ms cubic-bezier(0.23, 1, 0.32, 1)",
};

type Gesture = {
	startY: number;
	startRaw: number;
	decided: boolean;
	dead: boolean;
	samples: { y: number; t: number }[];
};

type SheetDemoProps = {
	label: string;
	modes: Curve["id"][];
};

export function SheetDemo({ label, modes }: SheetDemoProps) {
	const options = curves.filter((curve) => modes.includes(curve.id));
	const [mode, setMode] = useState(options[0].id);
	const curve = options.find((option) => option.id === mode) ?? options[0];
	// Raw finger offset from the detent, in px. Negative is up.
	const [raw, setRaw] = useState(0);
	const [settle, setSettle] = useState<keyof typeof ease | null>(null);
	const [open, setOpen] = useState(true);
	// How far the finger went above the detent, in pt.
	const [finger, setFinger] = useState(0);
	const gesture = useRef<Gesture | null>(null);

	const toY = (offset: number) =>
		offset >= 0 ? offset : -curve.lift(-offset * PT, ROOM) / PT;
	const y = toY(raw);
	// Before 1.2, a drag that started upward at the top was refused whole.
	const refusesUp = curve.id === "clamp" || curve.id === "room";

	const reduced = () =>
		window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	function moveTo(offset: number, how: keyof typeof ease) {
		setSettle(reduced() ? null : how);
		setRaw(offset);
	}

	function onPointerDown(event: PointerEvent<HTMLDivElement>) {
		if (!open || event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		// Grabbed mid-spring: start from where the sheet is, not where it goes.
		const visible = new DOMMatrixReadOnly(
			getComputedStyle(event.currentTarget).transform,
		).m42;
		const startRaw =
			visible >= 0 ? visible : -curve.unlift(-visible * PT, ROOM) / PT;
		gesture.current = {
			startY: event.clientY,
			startRaw,
			decided: false,
			dead: false,
			samples: [{ y: event.clientY, t: event.timeStamp }],
		};
		setSettle(null);
		setRaw(startRaw);
	}

	function onPointerMove(event: PointerEvent<HTMLDivElement>) {
		const g = gesture.current;
		if (!g) return;
		const dy = event.clientY - g.startY;
		if (!g.decided && Math.abs(dy) > SLOP) {
			g.decided = true;
			g.dead = refusesUp && dy < 0 && g.startRaw === 0;
		}
		const next = g.startRaw + dy;
		setFinger(Math.round(Math.max(0, -next) * PT));
		if (g.dead) return;
		g.samples = [
			...g.samples.filter((s) => event.timeStamp - s.t < 100),
			{ y: event.clientY, t: event.timeStamp },
		];
		setRaw(curve.id === "clamp" ? Math.max(0, next) : next);
	}

	function onPointerUp(event: PointerEvent<HTMLDivElement>) {
		const g = gesture.current;
		gesture.current = null;
		setFinger(0);
		if (!g || g.dead) return;
		const first = g.samples[0];
		const dt = event.timeStamp - first.t;
		// px per ms, positive is down.
		const velocity = dt > 0 ? (event.clientY - first.y) / dt : 0;
		// The fix: resolve a release above the detent as if from the detent.
		const from = Math.max(y, 0);
		const snapsBack = curve.id === "room" && y < 0;
		const away =
			!snapsBack && velocity > -0.05 && (velocity > 0.4 || from > SHEET * 0.25);
		if (away) {
			setOpen(false);
			moveTo(HIDDEN, "away");
		} else {
			moveTo(0, "back");
		}
	}

	function reopen() {
		setOpen(true);
		moveTo(0, "back");
	}

	const lift = Math.round(Math.max(0, -y) * PT);

	return (
		<DemoFrame label={label}>
			<div className="grid gap-4 p-4">
				{options.length > 1 && (
					<Choices
						label="Sheet version"
						options={options}
						value={mode}
						onChange={(id) => {
							setMode(id);
							reopen();
						}}
					/>
				)}
				<div
					className="relative mx-auto w-[13.5rem] overflow-hidden rounded-[2rem] border border-border bg-background"
					style={{ height: STAGE }}
				>
					<FakeScreen />
					{!open && (
						<button
							type="button"
							onClick={reopen}
							className="absolute inset-x-6 bottom-6 rounded-full border border-border bg-card py-2 font-mono text-xs text-tone-mid transition-[scale,color] duration-150 ease-(--ease-reveal) hover:text-tone-strong active:scale-[0.97]"
						>
							open the sheet again
						</button>
					)}
					<div
						aria-hidden="true"
						onPointerDown={onPointerDown}
						onPointerMove={onPointerMove}
						onPointerUp={onPointerUp}
						onPointerCancel={onPointerUp}
						className="absolute inset-x-0 cursor-grab touch-none rounded-t-[1.25rem] border border-b-0 border-border bg-card shadow-[0_-4px_16px_hsl(var(--tone-strong)/0.06)] select-none active:cursor-grabbing"
						style={{
							bottom: -FILL,
							height: SHEET + FILL,
							transform: `translateY(${y}px)`,
							transition: settle ? ease[settle] : "none",
						}}
					>
						<LogSheet />
					</div>
				</div>
				<p className="m-0 text-center font-mono text-xs text-tone-soft tabular-nums">
					finger {finger} pt past the top · sheet up {lift} pt
				</p>
			</div>
		</DemoFrame>
	);
}

function FakeScreen() {
	return (
		<div aria-hidden="true" className="grid gap-3 p-5 pt-10">
			<div className="h-3 w-24 rounded-[4px] bg-muted" />
			<div className="grid grid-cols-3 gap-2">
				{[0, 1, 2, 3, 4, 5].map((i) => (
					<div key={i} className="aspect-[2/3] rounded-md bg-muted" />
				))}
			</div>
			<div className="h-2.5 w-32 rounded-[4px] bg-muted" />
			<div className="h-2.5 w-20 rounded-[4px] bg-muted" />
		</div>
	);
}

function LogSheet() {
	return (
		<div className="grid gap-3 px-4 pt-2">
			<div className="mx-auto h-1 w-9 rounded-full bg-tone-faint/40" />
			<div className="grid gap-0.5">
				<p className="m-0 text-[0.85rem] font-[575] text-tone-strong">
					Bakemonogatari
				</p>
				<p className="m-0 text-xs text-tone-soft">
					Episode 3 · Mayoi Snail, Part 1
				</p>
			</div>
			<div className="flex flex-wrap gap-1">
				{["AniList", "Simkl", "Trakt", "Serializd"].map((name) => (
					<span
						key={name}
						className="rounded-full border border-border px-2 py-0.5 font-mono text-[0.65rem] text-tone-mid"
					>
						{name}
					</span>
				))}
			</div>
			<div className="rounded-full bg-primary py-2 text-center text-xs font-[575] text-primary-foreground">
				Log episode 3
			</div>
		</div>
	);
}
