import { useCallback, useRef, useState } from "react";

import { curves, PULL_LOOP_MS, pullLoop } from "@/lib/rubber-band";

import { DemoFrame, PlayButton, reducedMotion } from "./demo-frame";

// Points free above the detent: a sheet at about a third of an iPhone 17 Pro.
const ROOM = 600;
const MAX_X = 500;
const MAX_Y = 260;
const W = 600;
const H = 280;
const PAD = { top: 12, right: 92, bottom: 30, left: 40 };

const sx = (x: number) => PAD.left + (x / MAX_X) * (W - PAD.left - PAD.right);
const sy = (y: number) =>
	H - PAD.bottom - (y / MAX_Y) * (H - PAD.top - PAD.bottom);

const tone = {
	clamp: "text-tone-faint",
	linear: "text-tone-soft",
	room: "text-tone-mid",
	native: "text-link",
};

// One sheet measured on the simulator: a 350 pt drag lifts it 68.5 to 70.5 pt.
const measured = { x: 350, y: 69.5 };

const lifts = curves.map((curve) => {
	const at = (x: number) => curve.lift(x, ROOM);
	const points = Array.from({ length: 101 }, (_, i) => {
		const x = (i / 100) * MAX_X;
		return `${sx(x).toFixed(1)},${sy(at(x)).toFixed(1)}`;
	}).join(" ");
	return { curve, at, points };
});

type Clock = { frame: number; start: number; from: number };

// Plays the pull loop from `from`, one state update per frame.
function run(clock: Clock, setOver: (over: number) => void, from: number) {
	clock.from = from;
	clock.start = 0;
	const tick = (now: number) => {
		if (!clock.start) clock.start = now;
		if (now - clock.start >= PULL_LOOP_MS) {
			clock.start = now;
			clock.from = pullLoop(PULL_LOOP_MS, 0);
		}
		setOver(pullLoop(now - clock.start, clock.from));
		clock.frame = requestAnimationFrame(tick);
	};
	clock.frame = requestAnimationFrame(tick);
}

const halt = (clock: Clock) => cancelAnimationFrame(clock.frame);

export function RubberBandChart() {
	const [over, setOver] = useState(240);
	const [playing, setPlaying] = useState(() => !reducedMotion());
	const clock = useRef<Clock>({ frame: 0, start: 0, from: 0 });
	// The frame clock is the one outside system here: start it when the chart
	// mounts, stop it when it unmounts.
	const mount = useCallback((node: HTMLDivElement | null) => {
		if (!node || reducedMotion()) return;
		run(clock.current, setOver, 240);
		return () => halt(clock.current);
	}, []);
	const native = Math.round(curves[3].lift(over, ROOM));
	const shown = Math.round(over);

	function toggle() {
		if (playing) halt(clock.current);
		else run(clock.current, setOver, over);
		setPlaying(!playing);
	}

	return (
		<DemoFrame label="finger past the top → sheet lift, in pt">
			<div ref={mount} className="grid gap-4 p-4">
				<svg
					viewBox={`0 0 ${W} ${H}`}
					role="img"
					aria-label="Four curves. Stops dead stays at 0. Half speed is a straight line. First try and merged both bend, but merged flattens near 110 pt, where a measured iOS sheet sits."
					className="h-auto w-full font-mono text-[14px]"
				>
					{[0, 100, 200].map((y) => (
						<g key={y} className="text-tone-faint">
							<line
								x1={PAD.left}
								x2={W - PAD.right}
								y1={sy(y)}
								y2={sy(y)}
								stroke="currentColor"
								strokeOpacity={0.2}
							/>
							<text
								x={PAD.left - 8}
								y={sy(y) + 4}
								textAnchor="end"
								fill="currentColor"
							>
								{y}
							</text>
						</g>
					))}
					{[0, 250, 500].map((x) => (
						<text
							key={x}
							x={sx(x)}
							y={H - 8}
							textAnchor="middle"
							className="fill-tone-faint"
						>
							{x}
						</text>
					))}
					<line
						x1={sx(over)}
						x2={sx(over)}
						y1={PAD.top}
						y2={sy(0)}
						className="stroke-tone-faint"
						strokeDasharray="2 4"
					/>
					<circle
						cx={sx(measured.x)}
						cy={sy(measured.y)}
						r={6}
						fill="none"
						className="stroke-link"
						strokeWidth={1.5}
						strokeDasharray="2 2"
					/>
					<text
						x={sx(measured.x) + 10}
						y={sy(measured.y) + 20}
						className="fill-link"
					>
						iOS, measured
					</text>
					{lifts.map(({ curve, at, points }) => {
						const merged = curve.id === "native";
						return (
							<g key={curve.id} className={tone[curve.id]}>
								<polyline
									points={points}
									fill="none"
									stroke="currentColor"
									strokeWidth={merged ? 2 : 1.5}
									strokeDasharray={
										merged || curve.id === "room" ? undefined : "4 4"
									}
								/>
								<circle
									cx={sx(over)}
									cy={sy(at(over))}
									r={3.5}
									fill="currentColor"
								/>
								<text
									x={W - PAD.right + 8}
									y={sy(at(MAX_X)) + 4}
									fill="currentColor"
								>
									{curve.label}
								</text>
							</g>
						);
					})}
				</svg>
				<label className="grid gap-2 font-mono text-xs text-tone-soft">
					<span className="flex items-center justify-between gap-3">
						<span>
							finger{" "}
							<span className="text-tone-strong tabular-nums">{shown} pt</span>{" "}
							past the top
						</span>
						<PlayButton playing={playing} onToggle={toggle} />
					</span>
					<input
						type="range"
						min={0}
						max={MAX_X}
						step={10}
						value={shown}
						onChange={(event) => {
							halt(clock.current);
							setPlaying(false);
							setOver(Number(event.target.value));
						}}
						aria-valuetext={`${shown} pt past the top. The merged sheet lifts ${native} pt.`}
						className="w-full accent-link"
					/>
				</label>
				<ul className="m-0 grid list-none grid-cols-4 gap-3 p-0">
					{lifts.map(({ curve, at }) => {
						const lift = at(over);
						const merged = curve.id === "native";
						return (
							<li key={curve.id} className="m-0 grid gap-1.5 font-mono text-xs">
								<div
									aria-hidden="true"
									className="relative h-16 overflow-hidden rounded-md border border-border bg-background"
								>
									<div
										className={`absolute inset-x-1.5 top-9 h-24 rounded-t-md border ${merged ? "border-link/50 bg-link/10" : "border-border bg-card"}`}
										style={{ transform: `translateY(${-lift * 0.13}px)` }}
									/>
								</div>
								<span className={tone[curve.id]}>{curve.label}</span>
								<span className="text-tone-soft tabular-nums">
									{Math.round(lift)} pt
								</span>
							</li>
						);
					})}
				</ul>
			</div>
		</DemoFrame>
	);
}
