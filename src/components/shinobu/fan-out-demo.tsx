import { useState } from "react";

import cook from "@/assets/blog/shinobu/covers/cook.jpg";
import sunny from "@/assets/blog/shinobu/covers/sunny.jpg";
import bakemonogatari from "@/assets/blog/shinobu/covers/bakemonogatari.jpg";
import perfectBlue from "@/assets/blog/shinobu/covers/perfect-blue.jpg";
import chainsawMan from "@/assets/blog/shinobu/covers/chainsaw-man.jpg";
import projectHailMary from "@/assets/blog/shinobu/covers/project-hail-mary.jpg";
import bakemonogatariNovel from "@/assets/blog/shinobu/covers/bakemonogatari-novel.jpg";
import { Demo, Fade, Reserve } from "./demo";
import { shinobu, trackers } from "./trackers";

const scenes = [
	{
		kind: "movie",
		title: "The Cook, the Thief, His Wife & Her Lover",
		year: 1989,
		cover: cook,
		targets: ["Simkl", "Letterboxd"],
		note: "Movies go to Simkl and to Letterboxd, the film diary.",
	},
	{
		kind: "tv episode",
		title: "It's Always Sunny in Philadelphia, 18×10",
		year: 2026,
		cover: sunny,
		targets: ["Simkl", "Serializd"],
		note: "TV goes to Simkl and to Serializd. Letterboxd does not track TV.",
	},
	{
		kind: "anime episode",
		title: "Bakemonogatari, ep. 3",
		year: 2009,
		cover: bakemonogatari,
		targets: ["Simkl", "AniList", "Serializd"],
		note: "AniList and Simkl track anime. Most anime also has a TMDB id, so it counts as TV too.",
	},
	{
		kind: "anime film",
		title: "Perfect Blue",
		year: 1998,
		cover: perfectBlue,
		targets: ["Simkl", "AniList", "Letterboxd"],
		note: "A movie to Letterboxd, an anime to AniList, and both to Simkl.",
	},
	{
		kind: "manga chapter",
		title: "Chainsaw Man, ch. 1",
		year: 2018,
		cover: chainsawMan,
		targets: ["AniList"],
		note: "Only AniList tracks manga.",
	},
	{
		kind: "book",
		title: "Project Hail Mary",
		year: 2021,
		cover: projectHailMary,
		targets: ["Hardcover"],
		note: "Books go to Hardcover, in pages or percent.",
	},
	{
		kind: "light novel",
		title: "Bakemonogatari, vol. 1",
		year: 2006,
		cover: bakemonogatariNovel,
		targets: ["AniList", "Hardcover"],
		note: "Hardcover tracks the book. AniList counts it as a volume of the light novel.",
	},
];

const SCENE_MS = 2400;
const W = 456;
const H = 320;
const CY = H / 2;
const POSTER = { x: 8, y: CY - 54, w: 72, h: 108 };
const HUB = { x: 140, size: 56 };
const ICON = { x: 330, size: 28 };
const rowY = (i: number) => CY + (i - 2) * 56;
const feed = `M${POSTER.x + POSTER.w} ${CY} H${HUB.x}`;
const branch = (y: number) => {
	const from = HUB.x + HUB.size;
	const to = ICON.x - 8;
	return `M${from} ${CY} C${from + 70} ${CY} ${to - 70} ${y} ${to} ${y}`;
};

// A dot: a near-zero dash with a round cap.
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
	const current = scenes[scene];
	const targets: string[] = current.targets;

	return (
		<Demo label="one log, every tracker">
			<Demo.Header>
				<Demo.Title
					kicker={`${current.kind} · ${current.year}`}
					reserve={scenes.map((option) => option.title)}
					className="font-[575]"
				>
					{current.title}
				</Demo.Title>
				<Demo.Play
					step={scene}
					ms={SCENE_MS}
					onDone={() => setScene((scene + 1) % scenes.length)}
				/>
			</Demo.Header>
			<Demo.Body>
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
						key={`poster-${scene}`}
						href={current.cover.src}
						x={POSTER.x}
						y={POSTER.y}
						width={POSTER.w}
						height={POSTER.h}
						preserveAspectRatio="xMidYMid slice"
						clipPath="url(#fan-poster)"
						className="motion-reduce:[animation-name:demo-fade]!"
						style={run("demo-enter", 250, 0, "var(--ease-reveal)")}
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
					<text
						x={HUB.x + HUB.size / 2}
						y={CY + HUB.size / 2 + 22}
						textAnchor="middle"
						className="fill-tone-strong"
					>
						Shinobu
					</text>
					<g key={`scene-${scene}`}>
						<path
							d={feed}
							fill="none"
							pathLength={100}
							strokeDasharray={100}
							strokeWidth={1.5}
							className="stroke-link/70 motion-reduce:animate-none!"
							style={run("demo-draw", 300, 80, "ease-in")}
						/>
						<path
							d={feed}
							{...dot}
							style={run("demo-travel", 300, 80, "ease-in")}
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
										style={run("demo-draw", 450, 380)}
									/>
									<path
										d={branch(rowY(i))}
										{...dot}
										style={run("demo-travel", 450, 380)}
									/>
								</g>
							) : null,
						)}
						<g
							className="origin-center [transform-box:fill-box] motion-reduce:animate-none!"
							style={run("demo-pulse", 240, 340)}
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
									className={on ? undefined : "opacity-30 grayscale"}
									style={
										on
											? run("demo-light", 200, 800, "var(--ease-reveal)")
											: undefined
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
			</Demo.Body>
			<Demo.Footer>
				<p className="m-0">
					<Reserve texts={scenes.map((option) => option.note)}>
						<Fade>{current.note}</Fade>
					</Reserve>
				</p>
			</Demo.Footer>
			<ul className="sr-only">
				{scenes.map((option) => (
					<li key={option.kind}>
						A {option.kind} goes to {option.targets.join(", ")}.
					</li>
				))}
			</ul>
		</Demo>
	);
}
