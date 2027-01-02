import { describe, expect, it } from "bun:test";

import { createVisit, type Game, type Visit } from "./visit";

const game: Game = { index: 1, frame: {} as HTMLIFrameElement };
const states: Record<Visit["name"], Visit> = {
	loading: { name: "loading" },
	arriving: { name: "arriving" },
	walking: { name: "walking" },
	entering: { name: "entering", game },
	playing: { name: "playing", game },
	leaving: { name: "leaving" },
	flat: { name: "flat" },
};

const walk = (...names: Visit["name"][]) => {
	const seen: string[] = [];
	const visit = createVisit(({ name }) => seen.push(name));
	for (const name of names) visit.move(states[name]);
	return { visit, seen };
};

describe("visit", () => {
	it("goes from the site to a game and back", () => {
		const path = [
			"arriving",
			"walking",
			"entering",
			"playing",
			"walking",
			"leaving",
		] as const;
		expect(walk(...path).seen).toEqual([...path]);
	});

	it("has a game only from the coin to the exit", () => {
		const { visit } = walk("walking");
		expect(visit.game).toBeUndefined();
		visit.move(states.entering);
		expect(visit.game).toBe(game);
		visit.move(states.playing);
		expect(visit.game).toBe(game);
		visit.move(states.walking);
		expect(visit.game).toBeUndefined();
	});

	it("starts a game only from the room", () => {
		for (const path of [["arriving"], ["walking", "leaving"]] as const) {
			const { visit, seen } = walk(...path);
			const before = visit.now;
			expect(() => visit.move(states.entering)).toThrow();
			expect(visit.now).toBe(before);
			expect(seen).toEqual([...path]);
		}
	});

	it("returns to the room when an exit is cancelled", () => {
		expect(walk("arriving", "leaving", "walking").visit.now.name).toBe(
			"walking",
		);
	});

	it("tells two visits to the same state apart", () => {
		const { visit } = walk("walking");
		const first = visit.move({ name: "entering", game });
		visit.move({ name: "walking" });
		visit.move({ name: "entering", game });
		expect(visit.now).not.toBe(first);
	});

	it("stays flat without WebGL", () => {
		const { visit } = walk("flat");
		expect(() => visit.move(states.walking)).toThrow();
	});
});
