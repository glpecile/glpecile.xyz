import {
	QueryClient,
	QueryClientProvider,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { Component, Suspense, useState, type ReactNode } from "react";
import { TextMorph } from "torph/react";

import type { FilmWithBlur } from "@/lib/blur";
import { type LetterboxdFilm, resizePoster } from "@/lib/letterboxd";
import { textMorphOptions } from "@/lib/text-morph";
import { cn } from "@/lib/utils";

const queryClient = new QueryClient({
	defaultOptions: {
		queries: { staleTime: 60_000, retry: 1 },
	},
});

type Layout = "grid" | "timeline";

type FilmsResponse = { films: LetterboxdFilm[] };

// `watchedDate` is date-only (`YYYY-MM-DD`). `new Date(str)` parses that as
// UTC midnight, which shifts the rendered day in negative-UTC timezones and
// breaks SSR/client hydration when the two disagree. Parse as a local
// calendar date so both sides always render the same day.
const parseLocalDate = (dateStr: string) => {
	const [year = 0, month = 1, day = 1] = dateStr.split("-").map(Number);
	return new Date(year, month - 1, day);
};

const formatDate = (dateStr: string | null) => {
	if (!dateStr) return "";
	return parseLocalDate(dateStr).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
};

const getMonthKey = (dateStr: string | null) => {
	if (!dateStr) return "unknown";
	const date = parseLocalDate(dateStr);
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const getMonthLabel = (dateStr: string | null) => {
	if (!dateStr) return "";
	return parseLocalDate(dateStr).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
	});
};

const groupFilmsByMonth = <T extends LetterboxdFilm>(filmList: T[]) => {
	const groups: { month: string; label: string; films: T[] }[] = [];
	let currentKey = "";

	for (const film of filmList) {
		const key = getMonthKey(film.watchedDate);
		if (key !== currentKey) {
			currentKey = key;
			groups.push({
				month: key,
				label: getMonthLabel(film.watchedDate),
				films: [film],
			});
		} else {
			groups[groups.length - 1]?.films.push(film);
		}
	}

	return groups;
};

const posterSrcSet = (url: string) => {
	const small = resizePoster(url, "0-300-0-450");
	return small ? `${small} 300w, ${url} 600w` : undefined;
};

// Raw Letterboxd poster URL in both the build-time and runtime render, backed
// by the same inline blur. Matching the `src` lets the browser reuse the loaded
// image when the island hydrates, so there is no reload flash. (The runtime
// `/_image` optimizer 404s on this prerendered site, so raw URLs are required.)
// The 1px frame makes each poster read like a TUI pane; the grid brightens it
// on hover like a focused one.
const Poster = ({
	film,
	sizes,
	className,
}: {
	film: FilmWithBlur;
	sizes: string;
	className: string;
}) => (
	<img
		sizes={sizes}
		srcSet={posterSrcSet(film.image)}
		src={film.image}
		alt=""
		width={300}
		height={450}
		loading="lazy"
		style={film.blur ? { backgroundImage: `url(${film.blur})` } : undefined}
		className={cn(
			"bg-muted border-border aspect-[2/3] rounded-md border bg-cover bg-center object-cover",
			className,
		)}
	/>
);

const FilmGrid = ({ films }: { films: FilmWithBlur[] }) => (
	<ol className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4">
		{films.map((film) => (
			<li key={film.url} className="odd:[--tilt:-1.5deg] even:[--tilt:1.5deg]">
				<a
					href={film.url}
					target="_blank"
					rel="noopener noreferrer"
					className="group block [-webkit-tap-highlight-color:transparent]"
				>
					{film.image ? (
						<Poster
							film={film}
							sizes="(min-width: 48rem) 144px, (min-width: 40rem) 30vw, calc(50vw - 2rem)"
							className="w-full group-active:scale-[0.97] motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-(--ease-reveal) motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:rotate-(--tilt)"
						/>
					) : (
						<div
							aria-hidden="true"
							className="aspect-[2/3] w-full rounded-md border border-border bg-muted p-3 group-hover:border-tone-mid group-active:scale-[0.97] motion-safe:transition-[border-color,translate,rotate,scale] motion-safe:duration-200 motion-safe:ease-(--ease-reveal) motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:rotate-(--tilt)"
						>
							<p className="text-sm leading-relaxed text-tone-mid">
								{film.title}
							</p>
						</div>
					)}
					<p className="mt-2 text-sm leading-snug">
						<span className="text-foreground transition-colors duration-150 group-hover:text-link">
							{film.title}
						</span>
						<span className="text-tone-faint">, {film.year}</span>
					</p>
				</a>
			</li>
		))}
	</ol>
);

const FilmTimeline = ({
	films,
	withTags,
}: {
	films: FilmWithBlur[];
	withTags: boolean;
}) => (
	<ol className="space-y-8">
		{groupFilmsByMonth(films).map((group) => (
			<li key={group.month} className="space-y-4">
				<h3 className="sticky top-0 z-10 -mx-6 bg-background px-6 py-2 font-[575] text-foreground lowercase">
					{group.label}
				</h3>
				<ol className="relative border-l border-border pl-6">
					{group.films.map((film) => (
						<li key={film.url} className="mb-6 last:mb-0">
							<div className="absolute -left-[4.5px] mt-2 size-2 rounded-full bg-tone-faint ring-4 ring-background" />
							<div className="flex gap-4">
								{film.image && (
									<a
										href={film.url}
										target="_blank"
										rel="noopener noreferrer"
										tabIndex={-1}
										aria-hidden="true"
										className="block shrink-0"
									>
										<Poster film={film} sizes="80px" className="w-16 sm:w-20" />
									</a>
								)}
								<div className="flex-1">
									{film.watchedDate && (
										<time className="font-mono text-xs text-tone-faint">
											{formatDate(film.watchedDate)}
										</time>
									)}
									<p className="mt-0.5">
										<a
											href={film.url}
											target="_blank"
											rel="noopener noreferrer"
											className="site-link"
										>
											{film.title}
										</a>
										<span className="text-tone-faint">, {film.year}</span>
										{film.liked && (
											<span
												className="ml-2 inline-block text-base leading-none text-link"
												role="img"
												aria-label="Liked"
											>
												&hearts;
											</span>
										)}
									</p>
									{withTags && film.tags.length > 0 && (
										<ul className="mt-1 flex flex-wrap gap-x-3 text-sm text-tone-faint">
											{film.tags.map((tag) => (
												<li key={tag.url}>
													<a
														href={tag.url}
														target="_blank"
														rel="noopener noreferrer"
														className="hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline"
													>
														#{tag.name}
													</a>
												</li>
											))}
										</ul>
									)}
								</div>
							</div>
						</li>
					))}
				</ol>
			</li>
		))}
	</ol>
);

const fetchFilms = async ({
	limit,
	tags,
}: {
	limit?: number;
	tags?: boolean;
}): Promise<FilmWithBlur[]> => {
	const params = new URLSearchParams();
	if (limit) params.set("limit", String(limit));
	if (tags) params.set("tags", "true");
	const query = params.toString();

	const response = await fetch(`/api/films.json${query ? `?${query}` : ""}`);
	if (!response.ok) throw new Error(`films request failed: ${response.status}`);

	const data = (await response.json()) as FilmsResponse;
	return data.films;
};

type Props = {
	films: FilmWithBlur[];
	limit?: number;
	tags?: boolean;
	layout?: Layout;
	allowLayoutSwitch?: boolean;
};

const EmptyState = () => (
	<p className="text-sm text-tone-soft">no films yet.</p>
);

const FilmListContent = ({
	films: initialFilms,
	limit,
	tags,
	layout,
	allowLayoutSwitch,
}: Props) => {
	const [view, setView] = useState<Layout>(layout ?? "grid");
	const [animate, setAnimate] = useState(false);
	// Seed with the build-time films so the first paint is real content, then
	// let react-query refresh in place. `initialDataUpdatedAt: 0` marks the
	// seed stale so a background refetch runs on mount without ever suspending.
	const { data: films } = useSuspenseQuery({
		queryKey: ["letterboxd", "films", { limit: limit ?? "all", tags: !!tags }],
		queryFn: () => fetchFilms({ limit, tags }),
		initialData: initialFilms,
		initialDataUpdatedAt: 0,
	});

	if (films.length === 0) return <EmptyState />;

	return (
		<div className="space-y-4">
			{allowLayoutSwitch && (
				<div className="flex flex-wrap items-center justify-between gap-3 text-sm text-tone-soft">
					<span>{films.length} recent watches</span>
					<button
						type="button"
						aria-label={`${view} view: switch to ${view === "grid" ? "timeline" : "grid"}`}
						onClick={(event) => {
							setAnimate(event.detail > 0);
							setView(view === "grid" ? "timeline" : "grid");
						}}
						className="site-link min-h-6 cursor-pointer"
					>
						<TextMorph {...textMorphOptions} disabled={!animate}>
							{`${view} view`}
						</TextMorph>
					</button>
				</div>
			)}
			{view === "timeline" ? (
				<FilmTimeline films={films} withTags={!!tags} />
			) : (
				<FilmGrid films={films} />
			)}
		</div>
	);
};

class FilmsErrorBoundary extends Component<
	{ children: ReactNode },
	{ hasError: boolean }
> {
	state = { hasError: false };

	static getDerivedStateFromError() {
		return { hasError: true };
	}

	render() {
		return this.state.hasError ? <EmptyState /> : this.props.children;
	}
}

export default function FilmListLoader(props: Props) {
	return (
		<QueryClientProvider client={queryClient}>
			<FilmsErrorBoundary>
				<Suspense fallback={<EmptyState />}>
					<FilmListContent {...props} />
				</Suspense>
			</FilmsErrorBoundary>
		</QueryClientProvider>
	);
}
