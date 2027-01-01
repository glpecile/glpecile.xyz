import { useRef, useState } from "react";

import { type GeocodeFeature, searchPlaces } from "@/lib/geocode";

type PlaceSearchProps = {
	placeholder: string;
	onSelect: (feature: GeocodeFeature) => void;
	onClear?: () => void;
};

/**
 * The search bar of a map demo: an input and a list of matching places.
 * Escape closes the list, and so does moving the focus out of it. A place
 * picked with the keyboard gives the focus back to the input.
 */
export function PlaceSearch({
	placeholder,
	onSelect,
	onClear,
}: PlaceSearchProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const pending = useRef(0);
	const [query, setQuery] = useState("");
	const [results, setResults] = useState<GeocodeFeature[]>([]);

	const close = () => {
		window.clearTimeout(pending.current);
		pending.current = 0;
		setResults([]);
	};

	const search = (value: string) => {
		setQuery(value);
		if (!value.trim()) {
			close();
			onClear?.();
			return;
		}
		window.clearTimeout(pending.current);
		const id = window.setTimeout(async () => {
			if (!inputRef.current) return;
			const features = await searchPlaces(value);
			if (pending.current === id) setResults(features);
		}, 250);
		pending.current = id;
	};

	return (
		<div
			className="relative border-b border-border bg-muted/30"
			onKeyDown={(event) => {
				if (event.key !== "Escape" || results.length === 0) return;
				event.preventDefault();
				close();
				inputRef.current?.focus();
			}}
			onBlur={({ currentTarget, relatedTarget }) => {
				if (!currentTarget.contains(relatedTarget)) close();
			}}
		>
			<div className="flex items-center gap-2 px-3 py-2 font-mono text-sm">
				<span aria-hidden="true" className="text-tone-faint">
					&gt;
				</span>
				<input
					ref={inputRef}
					type="search"
					placeholder={placeholder}
					value={query}
					onChange={(event) => search(event.currentTarget.value)}
					aria-label="Search a location"
					className="flex-1 bg-transparent font-mono text-sm text-tone-mid placeholder:text-tone-faint pointer-coarse:text-base"
				/>
			</div>
			{results.length > 0 ? (
				<ul
					onMouseDown={(event) => event.preventDefault()}
					className="absolute inset-x-0 top-full z-10 m-0 list-none border-y border-border bg-background p-0"
				>
					{results.map((feature) => (
						<li key={feature.id} className="mt-0">
							<button
								type="button"
								onClick={(event) => {
									close();
									setQuery(feature.place_name);
									if (event.detail === 0) inputRef.current?.focus();
									else inputRef.current?.blur();
									onSelect(feature);
								}}
								className="block w-full px-4 py-2 text-left font-mono text-xs wrap-anywhere text-tone-soft -outline-offset-2 hover:bg-muted hover:text-tone-mid"
							>
								{feature.place_name}
							</button>
						</li>
					))}
				</ul>
			) : null}
		</div>
	);
}
