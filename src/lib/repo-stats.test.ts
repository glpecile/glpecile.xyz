import { afterEach, describe, expect, it } from "bun:test";

import { fetchRepoStats, formatAge, formatStars } from "./repo-stats";
import { stubGlobal, unstubAllGlobals } from "./test-globals";

const now = new Date("2026-12-05T12:00:00Z");
const fallback = { created: "2026-02-16T09:45:09Z", stars: 543 };

describe("formatAge", () => {
	it("counts whole months under a year", () => {
		expect(formatAge("2026-02-16T09:45:09Z", now)).toBe("9 months old");
	});

	it("counts whole years after that", () => {
		expect(formatAge("2020-07-31T12:28:32Z", now)).toBe("6 years old");
	});

	it("says under a month for a new repo", () => {
		expect(formatAge("2026-11-20T00:00:00Z", now)).toBe("under a month old");
	});
});

describe("formatStars", () => {
	it("keeps small counts whole and compacts large ones", () => {
		expect(formatStars(543)).toBe("543 stars");
		expect(formatStars(9115)).toBe("9.1k stars");
	});
});

describe("fetchRepoStats", () => {
	afterEach(unstubAllGlobals);

	it("reads the created date and stars", async () => {
		stubGlobal("fetch", async () =>
			Response.json({
				created_at: "2026-02-16T09:45:09Z",
				stargazers_count: 600,
			}),
		);
		expect(await fetchRepoStats("a/b", fallback)).toEqual({
			created: "2026-02-16T09:45:09Z",
			stars: 600,
		});
	});

	it("falls back when GitHub rate-limits the request", async () => {
		stubGlobal("fetch", async () => new Response("", { status: 403 }));
		expect(await fetchRepoStats("a/b", fallback)).toBe(fallback);
	});

	it("falls back when the network fails", async () => {
		stubGlobal("fetch", async () => {
			throw new TypeError("offline");
		});
		expect(await fetchRepoStats("a/b", fallback)).toBe(fallback);
	});
});
