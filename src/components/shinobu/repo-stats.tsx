import { Suspense, use } from "react";

import {
	fetchRepoStats,
	formatAge,
	formatStars,
	type RepoStats,
} from "@/lib/repo-stats";

// `known` is what GitHub said at build time; it shows until the live numbers land.
const repos = [
	{
		name: "React Native Bottom Sheet",
		repo: "software-mansion/react-native-bottom-sheet",
		known: { created: "2026-02-16T09:45:09Z", stars: 543 },
	},
	{
		name: "@gorhom/bottom-sheet",
		repo: "gorhom/react-native-bottom-sheet",
		known: { created: "2020-07-31T12:28:32Z", stars: 9115 },
	},
];

// Read once when the island loads. Every render uses the same promise and date.
const now = new Date();
const live = Promise.all(repos.map((r) => fetchRepoStats(r.repo, r.known)));

export function RepoStatsList() {
	return (
		<Suspense fallback={<Rows stats={repos.map((r) => r.known)} />}>
			<Live />
		</Suspense>
	);
}

function Live() {
	return <Rows stats={use(live)} />;
}

function Rows({ stats }: { stats: RepoStats[] }) {
	return (
		<ul className="my-8 grid list-none gap-3 p-0">
			{repos.map((r, i) => (
				<li key={r.repo} className="m-0 flex items-baseline gap-3">
					<a
						href={`https://github.com/${r.repo}`}
						target="_blank"
						rel="noopener"
						className="site-link shrink-0 text-tone-strong no-underline hover:text-link"
					>
						{r.name}
					</a>
					<span
						aria-hidden="true"
						className="hidden min-w-4 flex-1 -translate-y-1 border-b border-dashed border-border sm:block"
					/>
					<span className="ml-auto shrink-0 font-mono text-xs text-tone-faint tabular-nums">
						{formatStars(stats[i].stars)} · {formatAge(stats[i].created, now)}
					</span>
				</li>
			))}
		</ul>
	);
}
