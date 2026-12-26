import { navigate } from "astro:transitions/client";

import { door } from "./door";
import { wirePad } from "./pad";
import { createRoom, preload, type Rect, type Room } from "./room";
import * as sound from "./sound";

const HOLD = 700;
/** Landscape leave button gutter in px. */
const GUTTER = 52;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const loaded = (frame: HTMLIFrameElement) =>
	new Promise<void>((done) =>
		frame.addEventListener("load", () => done(), { once: true }),
	);

const paints = () =>
	new Promise((done) =>
		requestAnimationFrame(() => requestAnimationFrame(done)),
	);

async function open(root: HTMLElement, signal: AbortSignal) {
	const find = <T extends HTMLElement>(name: string) =>
		root.querySelector<T>(`[data-${name}]`)!;
	const stage = find("stage");
	const deck = find("deck");
	const leave = find<HTMLButtonElement>("leave");
	const back = find<HTMLAnchorElement>("back");
	const mute = find<HTMLButtonElement>("mute");
	const full = find<HTMLButtonElement>("full");
	const cards = [...root.querySelectorAll<HTMLElement>("[data-card]")];
	const picks = [...root.querySelectorAll<HTMLButtonElement>("[data-pick]")];
	const slugs = cards.map((card) => card.dataset.card ?? "");
	const names = cards.map((card) => card.dataset.name ?? "");
	const bar = find("bar");
	const block = find("block");
	const details = find("details");
	const pad = find("pad");
	const touch = matchMedia("(pointer: coarse)").matches;
	const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const on = { signal };

	let released = false;
	const releaseDoor = () => {
		if (released) return;
		released = true;
		door.release();
	};
	signal.addEventListener("abort", releaseDoor);

	await preload();
	if (signal.aborted) return;

	const { pull } = door;
	door.pull = false;
	let at = Math.max(0, slugs.indexOf(location.hash.slice(1)));
	let playing: { index: number; frame: HTMLIFrameElement } | undefined;
	let swiped = false;
	let holdTimer = 0;
	let ignoreEsc = false;

	const stopHold = () => {
		clearTimeout(holdTimer);
		holdTimer = 0;
		delete leave.dataset.holding;
	};
	const startHold = () => {
		if (root.dataset.state !== "playing" || holdTimer) return;
		leave.dataset.holding = "";
		holdTimer = window.setTimeout(() => {
			stopHold();
			ignoreEsc = true;
			exitGame();
		}, HOLD);
	};

	function rectOf(index: number): Rect {
		const [w, h] = [stage.clientWidth, stage.clientHeight];
		if (!index) return { x: 0, y: 0, w, h };
		const { wide, keyed } = cards[index].dataset;
		const side = touch && keyed !== undefined;
		if (h < 500) {
			const left = bar.offsetLeft;
			const right = w - left - bar.offsetWidth;
			const inset = left + GUTTER;
			if (!side) return { x: inset, y: 0, w: w - inset - right, h };
			const edge = Math.max(inset, (w - (h * 16) / 9) / 2);
			return { x: edge, y: 0, w: w - edge * 2, h };
		}
		const hadKeys = deck.hasAttribute("data-keys");
		deck.toggleAttribute("data-keys", side);
		const deckTop = deck.offsetTop;
		deck.toggleAttribute("data-keys", hadKeys);
		const edge = w < 640 ? 0 : 14;
		const [fw, fh] = [w - edge * 2, deckTop - edge];
		const strip = (fw * 9) / 16;
		if (wide === undefined || strip > fh * 0.8)
			return { x: edge, y: edge, w: fw, h: fh };
		return { x: edge, y: edge + (fh - strip) * 0.4, w: fw, h: strip };
	}

	let room: Room;
	try {
		room = createRoom(find<HTMLCanvasElement & HTMLElement>("canvas"), {
			slugs,
			still,
			rectOf,
			clear: () => ({
				top: bar.offsetTop + bar.offsetHeight,
				bottom: block.offsetTop,
				right: block.offsetLeft + block.offsetWidth,
			}),
			onPick: (index) => {
				if (swiped || root.dataset.state !== "walking") return;
				if (index === at) act();
				else go(index);
			},
			onStep: sound.step,
		});
	} catch {
		root.dataset.state = "flat";
		releaseDoor();
		return;
	}
	signal.addEventListener("abort", () => {
		stopHold();
		sound.hush();
		room.dispose();
		door.exit = undefined;
	});

	const makeFrame = (src: string, title: string) => {
		const frame = document.createElement("iframe");
		if (src) frame.src = src;
		frame.title = title;
		frame.allow = `autoplay; fullscreen ${touch ? "'none'" : "'self'"}; gamepad; clipboard-write; web-share`;
		stage.append(frame);
		return frame;
	};

	back.href = door.from;
	const home = makeFrame(door.from, "The page you came from");
	home.inert = true;
	home.tabIndex = -1;
	let homePath = door.from;
	let leaving = false;
	const restoreHome = () => {
		if (!signal.aborted && homePath === door.from)
			home.contentWindow?.scrollTo({ top: door.scroll, behavior: "instant" });
	};
	async function prepareHome() {
		await loaded(home);
		if (signal.aborted) return;
		await home.contentDocument?.fonts.ready;
		restoreHome();
		return true;
	}
	const homeReady = prepareHome();

	function fitTicket() {
		delete block.dataset.compact;
		delete block.dataset.short;
		if (
			details.scrollHeight > details.clientHeight ||
			details.scrollWidth > details.clientWidth
		) {
			block.dataset.compact = "";
			if (details.scrollHeight > details.clientHeight) block.dataset.short = "";
		}
	}
	function show(index: number) {
		at = index;
		cards.forEach((card, i) => (card.hidden = i !== index));
		fitTicket();
		picks.forEach((pick, i) =>
			pick.setAttribute("aria-current", i === index ? "true" : "false"),
		);
	}
	function focusAction() {
		cards[at]
			.querySelector<HTMLElement>("[data-play], [data-browse]")
			?.focus({ preventScroll: true });
	}
	function go(index: number, focus = true) {
		const next = (index + slugs.length) % slugs.length;
		if (next === at || root.dataset.state !== "walking") return;
		show(next);
		if (focus) focusAction();
		room.stand(next);
		sound.murmur();
	}
	function act() {
		if (root.dataset.state !== "walking") return;
		if (at === 0) back.click();
		else void start(at);
	}
	async function start(index: number) {
		await navigate(`#${slugs[index]}`, { state: { arcadeFromRoom: true } });
		route();
	}

	function route() {
		if (location.pathname.replace(/\/+$/, "") !== "/arcade") return;
		const index = slugs.indexOf(location.hash.slice(1));
		if (playing?.index === index) return;
		if (playing) quit();
		if (index > 0) void play(index);
	}

	function watchEscape(frame: HTMLIFrameElement) {
		const inner = frame.contentWindow;
		if (!inner) return;
		inner.addEventListener(
			"keydown",
			(event) => {
				if (!event.isTrusted || event.key !== "Escape") return;
				startHold();
			},
			true,
		);
		inner.addEventListener(
			"keyup",
			(event) => {
				if (event.key === "Escape") {
					ignoreEsc = false;
					stopHold();
				}
			},
			true,
		);
		inner.addEventListener("blur", stopHold);
	}

	function aimDeck(index: number) {
		const { wide, keyed } = cards[index].dataset;
		deck.toggleAttribute("data-keys", touch && keyed !== undefined);
		deck.toggleAttribute("data-wide", wide !== undefined);
	}

	async function play(index: number) {
		show(index);
		const src = `/arcade/play/${slugs[index]}/index.html`;
		const frame = makeFrame(touch ? "" : src, names[index]);
		frame.style.visibility = "hidden";
		frame.addEventListener("load", () => watchEscape(frame));
		playing = { index, frame };
		const mine = playing;
		aimDeck(index);
		root.dataset.state = "entering";
		find("playing").textContent = names[index];
		sound.coin();
		await room.insert(index);
		if (playing !== mine) return;
		sound.hush();
		sound.powerOn();
		frame.style.visibility = "";
		room.attach(index, frame);
		await room.enter(index);
		if (playing !== mine) return;
		root.dataset.state = "playing";
		frame.dataset.landed = "";
		if (touch) frame.src = src;
		home.hidden = true;
		frame.focus({ preventScroll: true });
	}

	function quit() {
		if (!playing) return;
		const { index, frame } = playing;
		stopHold();
		letGo();
		playing = undefined;
		delete frame.dataset.landed;
		delete home.dataset.landed;
		home.hidden = false;
		root.dataset.state = "walking";
		room.stand(index);
		sound.powerOff();
		sound.murmur();
		focusAction();
		setTimeout(
			() => {
				frame.remove();
				room.detach(index, frame);
			},
			still ? 0 : 420,
		);
	}
	function exitGame() {
		if (root.dataset.state !== "playing") return;
		const state = history.state as { arcadeFromRoom?: boolean } | null;
		if (state?.arcadeFromRoom) history.back();
		else {
			history.replaceState(history.state, "", "/arcade");
			route();
		}
	}

	door.exit = async (path, navSignal) => {
		const aborted = () => signal.aborted || navSignal.aborted;
		const rollback = () => {
			if (signal.aborted) return;
			leaving = false;
			delete home.dataset.landed;
			if (!playing && root.dataset.state === "home") {
				root.dataset.state = "walking";
				room.stand(at);
				sound.murmur();
			}
		};
		if (aborted()) return;
		navSignal.addEventListener("abort", rollback, { once: true });
		leaving = true;
		if (playing) quit();
		sound.hush();
		root.dataset.state = "home";
		if (path !== homePath) {
			homePath = path;
			const ready = loaded(home);
			home.src = path;
			await Promise.race([ready, wait(1500)]);
		} else restoreHome();
		if (aborted()) return;
		show(0);
		await room.enter(0);
		if (aborted()) return;
		home.dataset.landed = "";
		await paints();
		if (aborted()) delete home.dataset.landed;
	};

	addEventListener("popstate", route, on);
	const letGo = wirePad(pad, () => playing?.frame, signal);
	const fit = () => {
		letGo();
		fitTicket();
		room.resize();
	};
	addEventListener("resize", fit, on);
	addEventListener(
		"blur",
		() => {
			ignoreEsc = false;
			stopHold();
			letGo();
		},
		on,
	);
	full.hidden = !document.fullscreenEnabled;
	const syncFull = () => {
		const active = Boolean(document.fullscreenElement);
		full.setAttribute("aria-pressed", active ? "true" : "false");
		full.setAttribute(
			"aria-label",
			active ? "Exit full screen" : "Full screen",
		);
	};
	syncFull();
	document.addEventListener("fullscreenchange", syncFull, on);
	leave.addEventListener("click", exitGame, on);
	full.addEventListener(
		"click",
		async () => {
			try {
				if (document.fullscreenElement) await document.exitFullscreen();
				else await document.documentElement.requestFullscreen?.();
			} catch {}
			syncFull();
			playing?.frame.focus({ preventScroll: true });
		},
		on,
	);
	const syncMute = () => {
		const off = sound.isMuted();
		mute.toggleAttribute("data-off", off);
		mute.setAttribute("aria-label", off ? "Turn sound on" : "Turn sound off");
	};
	syncMute();
	mute.addEventListener(
		"click",
		() => {
			const off = sound.toggleMuted();
			const wizMute = document.querySelector<HTMLButtonElement>("[data-sound]");
			if (wizMute && wizMute.hasAttribute("data-off") !== off) wizMute.click();
			if (!off) sound.murmur();
			syncMute();
		},
		on,
	);
	picks.forEach((pick, index) =>
		pick.addEventListener("click", (event) => go(index, event.detail > 0), on),
	);
	root.addEventListener(
		"click",
		(event) => {
			const target = event.target instanceof Element ? event.target : null;
			if (target?.closest("[data-browse]")) go(1);
			if (target?.closest("[data-play]")) act();
		},
		on,
	);

	document.addEventListener(
		"keydown",
		(event) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (root.dataset.state === "playing") {
				if (event.isTrusted && event.key === "Escape") startHold();
				return;
			}
			if (root.dataset.state !== "walking") return;
			if (event.key === "ArrowRight") go(at + 1);
			else if (event.key === "ArrowLeft") go(at - 1);
			else if (event.key === "Escape") {
				if (event.repeat || ignoreEsc) return;
				go(0);
			} else if (event.key === "Enter" || event.key === " ") {
				if (event.repeat) {
					event.preventDefault();
					return;
				}
				if (
					event.target instanceof Element &&
					event.target.closest("a, button")
				)
					return;
				if (at === 0) go(1);
				else act();
			} else return;
			event.preventDefault();
		},
		on,
	);
	document.addEventListener(
		"keyup",
		(event) => {
			if (event.key === "Escape") {
				ignoreEsc = false;
				stopHold();
			}
		},
		on,
	);

	let startX = 0;
	let pressing = false;
	const canvas = find("canvas");
	canvas.addEventListener(
		"pointerdown",
		(event) => {
			startX = event.clientX;
			pressing = true;
			swiped = false;
		},
		on,
	);
	canvas.addEventListener(
		"pointerup",
		(event) => {
			if (!pressing) return;
			pressing = false;
			const moved = event.clientX - startX;
			swiped = Math.abs(moved) > 36;
			if (swiped)
				go(Math.min(slugs.length - 1, Math.max(0, at - Math.sign(moved))));
		},
		on,
	);
	canvas.addEventListener(
		"pointercancel",
		() => {
			pressing = false;
			swiped = false;
		},
		on,
	);
	let wheeled = 0;
	canvas.addEventListener(
		"wheel",
		(event) => {
			const push =
				Math.abs(event.deltaX) > Math.abs(event.deltaY)
					? event.deltaX
					: event.deltaY;
			const now = performance.now();
			if (event.ctrlKey || event.metaKey) return;
			if (Math.abs(push) < 12 || now - wheeled < 420) return;
			wheeled = now;
			go(Math.min(slugs.length - 1, Math.max(0, at + Math.sign(push))));
		},
		{ signal, passive: true },
	);

	show(at);
	room.resize();
	room.attach(0, home);

	if (pull && at === 0) {
		root.dataset.state = "home";
		home.dataset.landed = "";
		void room.enter(0, true);
		const ready = await Promise.race([homeReady, wait(1500)]);
		if (signal.aborted || leaving) return;
		if (!ready) {
			delete home.dataset.landed;
			room.stand(0, false, true);
		}
		await paints();
		if (signal.aborted || leaving) return;
		releaseDoor();
		if (ready) {
			await paints();
			if (signal.aborted || leaving) return;
			delete home.dataset.landed;
			room.stand(0, true);
		}
		sound.powerOn();
		await wait(250);
		if (signal.aborted || leaving) return;
		sound.murmur();
	} else {
		releaseDoor();
		room.stand(at);
	}
	if (root.dataset.state === "home" || !root.dataset.state)
		root.dataset.state = "walking";
	route();
}

let visit: AbortController | undefined;

document.addEventListener("astro:before-swap", () => {
	visit?.abort();
	visit = undefined;
});

document.addEventListener("astro:page-load", () => {
	const root = document.querySelector<HTMLElement>("[data-arcade]");
	if (!root || visit || root.dataset.open !== undefined) return;
	root.dataset.open = "";
	visit = new AbortController();
	void open(root, visit.signal);
});
