import { useState } from "react";

import { Choices, DemoFrame } from "./demo-frame";

const trackers = [
	{ name: "Simkl", url: "https://simkl.com" },
	{ name: "Trakt", url: "https://trakt.tv" },
	{ name: "AniList", url: "https://anilist.co" },
	{ name: "Letterboxd", url: "https://letterboxd.com" },
	{ name: "Serializd", url: "https://www.serializd.com" },
	{ name: "Hardcover", url: "https://hardcover.app" },
];

// Mirrors src/lib/providers/routing.ts in the shinobu repo.
const kinds = [
	{
		id: "movie",
		label: "movie",
		targets: ["Simkl", "Trakt", "Letterboxd"],
		note: "Movies go to the general trackers and to Letterboxd, the film diary.",
	},
	{
		id: "tv",
		label: "tv episode",
		targets: ["Simkl", "Trakt", "Serializd"],
		note: "TV goes to the general trackers and to Serializd. Letterboxd does not track TV.",
	},
	{
		id: "anime",
		label: "anime episode",
		targets: ["Simkl", "Trakt", "AniList", "Serializd"],
		note: "AniList and Simkl track anime. Most anime also has a TMDB id, so it counts as TV too, and Trakt and Serializd get it.",
	},
	{
		id: "anime-film",
		label: "anime film",
		targets: ["Simkl", "Trakt", "AniList", "Letterboxd"],
		note: "AniList files it under anime. Trakt and Letterboxd file it under movies. It goes to both.",
	},
	{
		id: "manga",
		label: "manga chapter",
		targets: ["AniList"],
		note: "Only AniList tracks manga.",
	},
	{
		id: "book",
		label: "book",
		targets: ["Hardcover"],
		note: "Books go to Hardcover, in pages or percent.",
	},
	{
		id: "volume",
		label: "manga volume",
		targets: ["AniList", "Hardcover"],
		note: "Hardcover tracks the book. When the book is a volume of an AniList manga, AniList counts the volume too.",
	},
] as const;

type KindId = (typeof kinds)[number]["id"];

export function FanOutDemo() {
	const [id, setId] = useState<KindId>("movie");
	const kind = kinds.find((k) => k.id === id) ?? kinds[0];
	const targets: readonly string[] = kind.targets;

	return (
		<DemoFrame label="one log · pick what you just finished">
			<div className="grid gap-4 p-4">
				<Choices
					label="What you finished"
					options={[...kinds]}
					value={id}
					onChange={setId}
				/>
				<ul
					aria-live="polite"
					className="m-0 grid list-none gap-0.5 p-0 font-mono text-xs"
				>
					<li className="m-0 text-tone-strong">one log · {kind.label}</li>
					{trackers.map((tracker, index) => {
						const on = targets.includes(tracker.name);
						const branch = index === trackers.length - 1 ? "└──" : "├──";
						return (
							<li
								key={tracker.name}
								className={`m-0 flex gap-2 transition-colors duration-150 ${on ? "text-link" : "text-tone-faint"}`}
							>
								<span aria-hidden="true">{branch}</span>
								<span>{tracker.name}</span>
								<span className="sr-only">
									{on ? "gets the log" : "skipped"}
								</span>
								{on && <span aria-hidden="true">✓</span>}
							</li>
						);
					})}
				</ul>
				<p className="m-0 text-tone-soft">{kind.note}</p>
			</div>
		</DemoFrame>
	);
}
