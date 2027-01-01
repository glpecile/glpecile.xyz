import { afterEach, describe, expect, it, vi } from "bun:test";
import { stubGlobal, unstubAllGlobals } from "./test-globals";

import { getBlurPlaceholder, toDataUri } from "./blur";

describe("toDataUri", () => {
	it("encodes bytes as a base64 data uri", () => {
		const data = new TextEncoder().encode("hi");

		expect(toDataUri("image/webp", data)).toBe("data:image/webp;base64,aGk=");
	});

	it("handles empty data", () => {
		expect(toDataUri("image/webp", new Uint8Array())).toBe(
			"data:image/webp;base64,",
		);
	});
});

describe("getBlurPlaceholder", () => {
	const posterUrl = (id: string) =>
		`https://a.ltrbxd.com/resized/film-poster/${id}-0-600-0-900-crop.jpg`;

	afterEach(() => {
		unstubAllGlobals();
	});

	it("inlines the tiny variant as a data uri", async () => {
		const fetchMock = vi.fn().mockResolvedValue(
			new Response(new TextEncoder().encode("hi"), {
				headers: { "content-type": "image/jpeg" },
			}),
		);
		stubGlobal("fetch", fetchMock);

		expect(await getBlurPlaceholder(posterUrl("1"))).toBe(
			"data:image/jpeg;base64,aGk=",
		);
		expect(fetchMock).toHaveBeenCalledWith(
			"https://a.ltrbxd.com/resized/film-poster/1-0-35-0-52-crop.jpg",
		);
	});

	it("returns null when the image cannot be fetched", async () => {
		stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(new Response(null, { status: 404 })),
		);

		expect(await getBlurPlaceholder(posterUrl("2"))).toBe(null);
	});

	it("returns null for urls it cannot rewrite", async () => {
		const fetchMock = vi.fn();
		stubGlobal("fetch", fetchMock);

		expect(await getBlurPlaceholder("https://example.com/poster.jpg")).toBe(
			null,
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("caches results per url", async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response(null, { status: 404 }));
		stubGlobal("fetch", fetchMock);

		await getBlurPlaceholder(posterUrl("3"));
		await getBlurPlaceholder(posterUrl("3"));

		expect(fetchMock).toHaveBeenCalledTimes(1);
	});
});
