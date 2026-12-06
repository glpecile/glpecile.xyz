import { describe, expect, it } from "bun:test";

import { curves, pullLoop, rubberBand, unRubberBand } from "./rubber-band";

const lift = (id: string, over: number, room: number) =>
	curves.find((curve) => curve.id === id)?.lift(over, room);

describe("rubberBand", () => {
	it("follows at 0.55 at first", () => {
		expect(rubberBand(1, 1000)).toBeCloseTo(0.55, 2);
	});

	it("never reaches the dimension", () => {
		expect(rubberBand(1e6, 110)).toBeLessThan(110);
	});

	it("does not move without room", () => {
		expect(rubberBand(200, 0)).toBe(0);
	});

	it("round-trips through unRubberBand", () => {
		expect(unRubberBand(rubberBand(240, 200), 200)).toBeCloseTo(240, 6);
	});
});

describe("curves", () => {
	it("matches the native sheet: a 350 pt drag lifts about 70 pt", () => {
		expect(lift("native", 350, 600)).toBeCloseTo(70, 0);
	});

	it("caps the lift at the room above the detent", () => {
		expect(lift("native", 350, 40)).toBeLessThan(40);
	});

	it("stays put before the fix", () => {
		expect(lift("clamp", 350, 600)).toBe(0);
	});
});

describe("pullLoop", () => {
	it("springs back from where the finger was", () => {
		expect(pullLoop(0, 240)).toBe(240);
		expect(pullLoop(450, 240)).toBe(0);
	});

	it("rests, pulls out to the peak and holds", () => {
		expect(pullLoop(600, 420)).toBe(0);
		expect(pullLoop(1400, 420)).toBeCloseTo(210, 5);
		expect(pullLoop(2300, 420)).toBe(420);
	});
});
