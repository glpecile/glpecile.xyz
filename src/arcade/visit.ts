/** A game on a cabinet, and the frame that runs it. */
export type Game = { index: number; frame: HTMLIFrameElement };

/**
 * Where the visitor is. `arriving` pulls back from the first screen, `walking`
 * is the room, `entering` goes from the coin to the screen of the game, and
 * `leaving` goes into the first screen. `flat` is the page without WebGL.
 */
export type Visit =
	| { name: "loading" | "arriving" | "walking" | "leaving" | "flat" }
	| { name: "entering" | "playing"; game: Game };

const moves: Record<Visit["name"], readonly Visit["name"][]> = {
	loading: ["arriving", "walking", "flat"],
	arriving: ["walking", "leaving"],
	walking: ["entering", "leaving"],
	entering: ["playing", "walking"],
	playing: ["walking"],
	leaving: ["walking"],
	flat: [],
};

/** Holds the visit. `move` throws on a step that `moves` does not list. */
export function createVisit(onMove: (visit: Visit) => void) {
	let now: Visit = { name: "loading" };
	return {
		/** A new object after each move: compare it to know if the visit moved on. */
		get now() {
			return now;
		},
		get game() {
			return "game" in now ? now.game : undefined;
		},
		move(next: Visit) {
			if (!moves[now.name].includes(next.name))
				throw new Error(`arcade visit: ${now.name} to ${next.name}`);
			now = next;
			onMove(next);
			return next;
		},
	};
}
