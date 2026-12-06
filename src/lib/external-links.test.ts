import { describe, expect, it } from "bun:test";

import { externalLinks } from "./external-links";

const run = (href: string) => {
	const set: Record<string, string> = {};
	externalLinks("https://glpecile.xyz").element.visit(
		{ properties: { href } },
		{ setProperty: (_node, key, value) => (set[key] = value) },
	);
	return set;
};

describe("externalLinks", () => {
	it("opens other sites in a new tab", () => {
		expect(run("https://github.com/glpecile/shinobu")).toEqual({
			target: "_blank",
			rel: "noopener",
		});
	});

	it("keeps links to this site in the same tab", () => {
		expect(run("https://glpecile.xyz/blog")).toEqual({});
	});

	it("keeps relative links and anchors in the same tab", () => {
		expect(run("/blog/hachikuji")).toEqual({});
		expect(run("#why-this-sheet")).toEqual({});
	});
});
