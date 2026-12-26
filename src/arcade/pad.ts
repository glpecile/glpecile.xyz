const keys = {
	ArrowLeft: ["ArrowLeft", 37],
	ArrowRight: ["ArrowRight", 39],
	ArrowUp: ["ArrowUp", 38],
	ArrowDown: ["ArrowDown", 40],
	Space: [" ", 32],
	KeyX: ["x", 88],
	Escape: ["Escape", 27],
} as const;

type Code = keyof typeof keys;
const isCode = (code = ""): code is Code => code in keys;

/** Turns touches on the panel into key presses in a game. A thumb can slide from button to button. */
export function wirePad(
	pad: HTMLElement,
	game: () => HTMLIFrameElement | undefined,
	signal: AbortSignal,
) {
	const active = new Set<number>();
	const held = new Map<number, HTMLElement>();

	function send(type: "keydown" | "keyup", button: HTMLElement) {
		const code = button.dataset.key;
		const inner = game()?.contentWindow;
		if (!inner || !isCode(code)) return;
		const [key, keyCode] = keys[code];
		const target = inner.document.querySelector("canvas") ?? inner.document;
		target.dispatchEvent(
			new KeyboardEvent(type, {
				code,
				key,
				keyCode,
				bubbles: true,
				cancelable: true,
			}),
		);
	}
	function lift(id: number) {
		const button = held.get(id);
		if (!button) return;
		held.delete(id);
		if ([...held.values()].includes(button)) return;
		delete button.dataset.down;
		send("keyup", button);
	}
	function press(event: PointerEvent) {
		const button = document
			.elementFromPoint(event.clientX, event.clientY)
			?.closest<HTMLElement>("[data-key]");
		if (!button || !pad.contains(button)) {
			lift(event.pointerId);
			return;
		}
		if (held.get(event.pointerId) === button) return;
		lift(event.pointerId);
		const fresh = ![...held.values()].includes(button);
		held.set(event.pointerId, button);
		if (!fresh) return;
		button.dataset.down = "";
		send("keydown", button);
	}

	const on = { signal };
	pad.addEventListener(
		"pointerdown",
		(event) => {
			if (!(
				event.target instanceof Element && event.target.closest("[data-key]")
			))
				return;
			pad.setPointerCapture(event.pointerId);
			active.add(event.pointerId);
			press(event);
		},
		on,
	);
	pad.addEventListener(
		"pointermove",
		(event) => {
			if (active.has(event.pointerId)) press(event);
		},
		on,
	);
	for (const type of [
		"pointerup",
		"pointercancel",
		"lostpointercapture",
	] as const)
		pad.addEventListener(
			type,
			(event) => {
				active.delete(event.pointerId);
				lift(event.pointerId);
			},
			on,
		);
	pad.addEventListener("contextmenu", (event) => event.preventDefault(), on);

	return () => {
		active.clear();
		[...held.keys()].forEach(lift);
	};
}
