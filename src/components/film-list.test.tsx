import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "bun:test";

import type { FilmWithBlur } from "@/lib/blur";

import FilmListLoader from "./film-list";

const film: FilmWithBlur = {
	title: "Jo",
	year: "2024",
	url: "https://letterboxd.com/film/jo/",
	image: "",
	watchedDate: null,
	liked: false,
	tags: [],
};

describe("film grid", () => {
	it("names a film without a poster once", () => {
		const html = renderToStaticMarkup(
			<FilmListLoader films={[film]} layout="grid" />,
		);
		const box = html.match(/<div[^>]*aspect-\[2\/3\][^>]*>/)?.[0];
		expect(box).toContain('aria-hidden="true"');
	});
});
