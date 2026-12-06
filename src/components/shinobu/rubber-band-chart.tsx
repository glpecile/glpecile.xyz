import { useState } from "react";

import { curves } from "@/lib/rubber-band";

import { DemoFrame } from "./demo-frame";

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

export function RubberBandChart() {
	const [over, setOver] = useState(240);
	const lifts = curves.map((curve) => ({
		curve,
		at: (x: number) => curve.lift(x, ROOM),
	}));
	const native = Math.round(curves[3].lift(over, ROOM));

	return (
		<DemoFrame label="finger past the top → sheet lift, in pt">
			<div className="grid gap-4 p-4">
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
					{lifts.map(({ curve, at }) => {
						const points = Array.from({ length: 101 }, (_, i) => {
							const x = (i / 100) * MAX_X;
							return `${sx(x).toFixed(1)},${sy(at(x)).toFixed(1)}`;
						});
						const merged = curve.id === "native";
						return (
							<g key={curve.id} className={tone[curve.id]}>
								<polyline
									points={points.join(" ")}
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
					<span>
						finger{" "}
						<span className="text-tone-strong tabular-nums">{over} pt</span>{" "}
						past the top
					</span>
					<input
						type="range"
						min={0}
						max={MAX_X}
						step={10}
						value={over}
						onChange={(event) => setOver(Number(event.target.value))}
						aria-valuetext={`${over} pt past the top. The merged sheet lifts ${native} pt.`}
						className="w-full accent-link"
					/>
				</label>
				<ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-1 p-0 font-mono text-xs sm:grid-cols-4">
					{lifts.map(({ curve, at }) => (
						<li key={curve.id} className={`m-0 ${tone[curve.id]}`}>
							{curve.label}{" "}
							<span className="tabular-nums">{Math.round(at(over))} pt</span>
						</li>
					))}
				</ul>
			</div>
		</DemoFrame>
	);
}
