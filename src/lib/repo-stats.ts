export type RepoStats = { created: string; stars: number };

const compact = new Intl.NumberFormat("en", {
	notation: "compact",
	maximumFractionDigits: 1,
});

export const formatStars = (stars: number) =>
	`${compact.format(stars).toLowerCase()} stars`;

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

export const formatAge = (created: string, now: Date) => {
	const from = new Date(created);
	const months =
		(now.getFullYear() - from.getFullYear()) * 12 +
		now.getMonth() -
		from.getMonth() -
		(now.getDate() < from.getDate() ? 1 : 0);
	if (months < 1) return "under a month old";
	if (months < 12) return `${plural(months, "month")} old`;
	return `${plural(Math.floor(months / 12), "year")} old`;
};

// GitHub's repository payload, or `fallback` when the request fails or the
// shape is wrong (an unauthenticated client gets 60 requests an hour).
export async function fetchRepoStats(
	repo: string,
	fallback: RepoStats,
): Promise<RepoStats> {
	try {
		const response = await fetch(`https://api.github.com/repos/${repo}`);
		if (!response.ok) return fallback;
		const data: unknown = await response.json();
		if (
			typeof data === "object" &&
			data !== null &&
			"created_at" in data &&
			"stargazers_count" in data &&
			typeof data.created_at === "string" &&
			typeof data.stargazers_count === "number"
		) {
			return { created: data.created_at, stars: data.stargazers_count };
		}
		return fallback;
	} catch {
		return fallback;
	}
}
