import { describe, expect, it } from "bun:test";

import { resizePoster } from "./letterboxd";

describe("resizePoster", () => {
	it("rewrites film poster urls to another size", () => {
		expect(
			resizePoster(
				"https://a.ltrbxd.com/resized/film-poster/8/6/9/6/4/4/869644-la-cocina-0-600-0-900-crop.jpg?v=230fd72fce",
				"0-300-0-450",
			),
		).toBe(
			"https://a.ltrbxd.com/resized/film-poster/8/6/9/6/4/4/869644-la-cocina-0-300-0-450-crop.jpg?v=230fd72fce",
		);
	});

	it("rewrites alternate upload poster urls", () => {
		expect(
			resizePoster(
				"https://a.ltrbxd.com/resized/sm/upload/he/wz/f9/h1/6gtHgAxgemVd3pIQlbg4YoniqEY-0-600-0-900-crop.jpg?v=c86fe09a93",
				"0-35-0-52",
			),
		).toBe(
			"https://a.ltrbxd.com/resized/sm/upload/he/wz/f9/h1/6gtHgAxgemVd3pIQlbg4YoniqEY-0-35-0-52-crop.jpg?v=c86fe09a93",
		);
	});

	it("returns null for urls without a size segment", () => {
		expect(resizePoster("https://example.com/poster.jpg", "0-300-0-450")).toBe(
			null,
		);
	});
});
