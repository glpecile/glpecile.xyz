// UIScrollView's rubber band: the drag moves the element at 0.55 at first,
// less with every pixel, and never past `dimension`.
const COEFFICIENT = 0.55;

export const rubberBand = (over: number, dimension: number) =>
	dimension > 0
		? (1 - 1 / ((over * COEFFICIENT) / dimension + 1)) * dimension
		: 0;

// The drag that gives a `lift`, so a sheet grabbed mid-spring keeps its place.
export const unRubberBand = (lift: number, dimension: number) =>
	dimension > lift
		? (lift * dimension) / (COEFFICIENT * (dimension - lift))
		: Number.POSITIVE_INFINITY;

// How far past its largest detent a UISheetPresentationController lifts, in
// points, measured on iOS 26.5 by react-native-bottom-sheet#141.
export const NATIVE_LIMIT = 110;

export type Curve = {
	id: "clamp" | "linear" | "room" | "native";
	label: string;
	// The lift, in points, for a drag `over` points past the detent, with
	// `room` points free above it.
	lift: (over: number, room: number) => number;
	// The drag that gives `lift`.
	unlift: (lift: number, room: number) => number;
};

export const curves: Curve[] = [
	{ id: "clamp", label: "stops dead", lift: () => 0, unlift: () => 0 },
	{
		id: "linear",
		label: "half speed",
		lift: (over) => over * 0.5,
		unlift: (lift) => lift * 2,
	},
	{
		id: "room",
		label: "first try",
		lift: (over, room) => rubberBand(over, room),
		unlift: (lift, room) => unRubberBand(lift, room),
	},
	{
		id: "native",
		label: "merged",
		lift: (over, room) => rubberBand(over, Math.min(NATIVE_LIMIT, room)),
		unlift: (lift, room) => unRubberBand(lift, Math.min(NATIVE_LIMIT, room)),
	},
];

// One loop of a finger pulling past the top: let go of `from` and spring back,
// rest, pull out to `peak`, hold. `t` is in ms from the start of the loop.
export const PULL_LOOP_MS = 2600;

export function pullLoop(t: number, from: number, peak = 420) {
	const easeOut = (p: number) => 1 - (1 - p) ** 3;
	const easeInOut = (p: number) =>
		p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
	if (t < 450) return from * (1 - easeOut(t / 450));
	if (t < 700) return 0;
	if (t < 2100) return peak * easeInOut((t - 700) / 1400);
	return peak;
}
