import { useState } from "react";

import perfectDays from "@/assets/blog/shinobu/covers/perfect-days.jpg";
import severance from "@/assets/blog/shinobu/covers/severance.jpg";
import bakemonogatari from "@/assets/blog/shinobu/covers/bakemonogatari.jpg";
import perfectBlue from "@/assets/blog/shinobu/covers/perfect-blue.jpg";
import chainsawMan from "@/assets/blog/shinobu/covers/chainsaw-man.jpg";
import projectHailMary from "@/assets/blog/shinobu/covers/project-hail-mary.jpg";
import bakemonogatariNovel from "@/assets/blog/shinobu/covers/bakemonogatari-novel.jpg";
import { DemoFrame, PlayButton, reducedMotion, Timer } from "./demo-frame";
import { shinobu, trackers } from "./trackers";

// Mirrors src/lib/providers/routing.ts in the shinobu repo.
const scenes = [
	{
		kind: "movie",
		title: "Perfect Days",
		cover: perfectDays,
		targets: ["Simkl", "Trakt", "Letterboxd"],
		note: "Movies go to the general trackers and to Letterboxd, the film diary.",
	},
	{
		kind: "tv episode",
		title: "Severance, 2×10",
		cover: severance,
		targets: ["Simkl", "Trakt", "Serializd"],
		note: "TV goes to the general trackers and to Serializd. Letterboxd does not track TV.",
	},
	{
		kind: "anime episode",
		title: "Bakemonogatari, ep. 3",
		cover: bakemonogatari,
		targets: ["Simkl", "Trakt", "AniList", "Serializd"],
		note: "AniList and Simkl track anime. Most anime also has a TMDB id, so it counts as TV too.",
	},
	{
		kind: "anime film",
		title: "Perfect Blue",
		cover: perfectBlue,
		targets: ["Simkl", "Trakt", "AniList", "Letterboxd"],
		note: "A movie to Trakt and Letterboxd, an anime to AniList. It goes to all of them.",
	},
	{
		kind: "manga chapter",
		title: "Chainsaw Man, ch. 200",
		cover: chainsawMan,
		targets: ["AniList"],
		note: "Only AniList tracks manga.",
	},
	{
		kind: "book",
		title: "Project Hail Mary",
		cover: projectHailMary,
		targets: ["Hardcover"],
		note: "Books go to Hardcover, in pages or percent.",
	},
	{
		kind: "light novel",
		title: "Bakemonogatari, vol. 1",
		cover: bakemonogatariNovel,
		targets: ["AniList", "Hardcover"],
		note: "Hardcover tracks the book. AniList counts it as a volume of the light novel.",
	},
];

const SCENE_MS = 3600;
const W = 456;
const H = 320;
const CY = H / 2;
const POSTER = { x: 8, y: CY - 54, w: 72, h: 108 };
const HUB = { x: 140, size: 56 };
const ICON = { x: 330, size: 28 };
const rowY = (i: number) => 40 + i * 48;
const feed = `M${POSTER.x + POSTER.w} ${CY} H${HUB.x}`;
const branch = (y: number) => {
	const from = HUB.x + HUB.size;
	const to = ICON.x - 8;
	return `M${from} ${CY} C${from + 70} ${CY} ${to - 70} ${y} ${to} ${y}`;
};

// A dot is a near-zero dash with a round cap; moving the offset moves it.
const dot = {
	fill: "none",
	pathLength: 100,
	strokeDasharray: "0.5 200",
	strokeLinecap: "round",
	strokeWidth: 6,
	className: "stroke-link opacity-0 motion-reduce:hidden",
} as const;

const run = (
	name: string,
	ms: number,
	delay: number,
	easing = "ease-in-out",
) => ({
	animation: `${name} ${ms}ms ${easing} ${delay}ms both`,
});

export function FanOutDemo() {
	const [scene, setScene] = useState(0);
	const [playing, setPlaying] = useState(() => !reducedMotion());
	const current = scenes[scene];
	const targets: string[] = current.targets;

	return (
		<DemoFrame label="one log, every tracker">
			<div className="grid gap-3 p-4">
				<div className="flex items-start justify-between gap-3">
					<div
						key={scene}
						className="grid gap-0.5 motion-reduce:animate-none!"
						style={run("demo-enter", 250, 0, "ease-out")}
					>
						<span className="font-mono text-xs text-tone-soft">
							{current.kind}
						</span>
						<span className="font-[575] text-tone-strong">{current.title}</span>
					</div>
					<PlayButton playing={playing} onToggle={() => setPlaying(!playing)} />
				</div>
				<svg
					viewBox={`0 0 ${W} ${H}`}
					role="img"
					aria-label={`One ${current.kind} log goes through Shinobu to ${targets.join(", ")}.`}
					className="h-auto w-full text-[16px]"
				>
					<clipPath id="fan-poster">
						<rect
							x={POSTER.x}
							y={POSTER.y}
							width={POSTER.w}
							height={POSTER.h}
							rx={6}
						/>
					</clipPath>
					<image
						key={scene}
						href={current.cover.src}
						x={POSTER.x}
						y={POSTER.y}
						width={POSTER.w}
						height={POSTER.h}
						preserveAspectRatio="xMidYMid slice"
						clipPath="url(#fan-poster)"
						className="motion-reduce:animate-none!"
						style={run("demo-enter", 250, 0, "ease-out")}
					/>
					<rect
						x={POSTER.x}
						y={POSTER.y}
						width={POSTER.w}
						height={POSTER.h}
						rx={6}
						fill="none"
						className="stroke-border"
					/>
					<path d={feed} fill="none" className="stroke-tone-faint/40" />
					{trackers.map((tracker, i) => (
						<path
							key={tracker.name}
							d={branch(rowY(i))}
							fill="none"
							className="stroke-tone-faint/25"
						/>
					))}
					<g key={scene}>
						<path
							d={feed}
							{...dot}
							style={run("demo-travel", 450, 150, "ease-in")}
						/>
						{trackers.map((tracker, i) =>
							targets.includes(tracker.name) ? (
								<g key={tracker.name}>
									<path
										d={branch(rowY(i))}
										fill="none"
										pathLength={100}
										strokeDasharray={100}
										strokeWidth={1.5}
										className="stroke-link/70 motion-reduce:animate-none!"
										style={run("demo-draw", 650, 650)}
									/>
									<path
										d={branch(rowY(i))}
										{...dot}
										style={run("demo-travel", 650, 650)}
									/>
								</g>
							) : null,
						)}
						<g
							className="origin-center [transform-box:fill-box] motion-reduce:animate-none!"
							style={run("demo-pulse", 300, 560)}
						>
							<rect
								x={HUB.x}
								y={CY - HUB.size / 2}
								width={HUB.size}
								height={HUB.size}
								rx={14}
								className="fill-card stroke-border"
							/>
							<image
								href={shinobu.src}
								x={HUB.x + 10}
								y={CY - HUB.size / 2 + 10}
								width={HUB.size - 20}
								height={HUB.size - 20}
							/>
						</g>
						{trackers.map((tracker, i) => {
							const on = targets.includes(tracker.name);
							return (
								<g
									key={tracker.name}
									className={
										on ? "motion-reduce:animate-none!" : "opacity-30 grayscale"
									}
									style={
										on ? run("demo-light", 250, 1250, "ease-out") : undefined
									}
								>
									<image
										href={tracker.icon.src}
										x={ICON.x}
										y={rowY(i) - ICON.size / 2}
										width={ICON.size}
										height={ICON.size}
									/>
									<text
										x={ICON.x + ICON.size + 10}
										y={rowY(i) + 5}
										className={on ? "fill-tone-strong" : "fill-tone-soft"}
									>
										{tracker.name}
									</text>
								</g>
							);
						})}
					</g>
				</svg>
				<p className="m-0 min-h-[3em] text-tone-soft">{current.note}</p>
				<div className="h-0.5 overflow-hidden rounded-full bg-muted">
					<Timer
						key={`${scene}-${playing}`}
						ms={SCENE_MS}
						playing={playing}
						onDone={() => setScene((scene + 1) % scenes.length)}
						className="h-full bg-link/60"
					/>
				</div>
				<ul className="sr-only">
					{scenes.map((option) => (
						<li key={option.kind}>
							A {option.kind} goes to {option.targets.join(", ")}.
						</li>
					))}
				</ul>
			</div>
		</DemoFrame>
	);
}
