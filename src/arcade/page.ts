import { navigate } from "astro:transitions/client";

import { door } from "./door";
import { wirePad } from "./pad";
import { createRoom, preload, type Rect, type Room } from "./room";
import * as sound from "./sound";

const HOLD = 700;
/** Room for the leave button next to a game on a phone in landscape. */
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

	await preload();
	if (signal.aborted) return;

	const { pull } = door;
	door.pull = false;
	let at = Math.max(0, slugs.indexOf(location.hash.slice(1)));
	let playing: { index: number; frame: HTMLIFrameElement } | undefined;
	let pushed = false;
	let swiped = false;

	function rectOf(index: number): Rect {
		const [w, h] = [stage.clientWidth, stage.clientHeight];
		if (!index) return { x: 0, y: 0, w, h };
		const { wide, keyed } = cards[index].dataset;
		const side = touch && keyed !== undefined;
		deck.toggleAttribute("data-keys", side);
		if (h < 500) {
			const left = bar.offsetLeft;
			const right = w - left - bar.offsetWidth;
			const inset = left + GUTTER;
			if (!side) return { x: inset, y: 0, w: w - inset - right, h };
			const edge = Math.max(inset, (w - (h * 16) / 9) / 2);
			return { x: edge, y: 0, w: w - edge * 2, h };
		}
		const edge = w < 640 ? 0 : 14;
		const [fw, fh] = [w - edge * 2, deck.offsetTop - edge];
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
		door.release();
		return;
	}
	signal.addEventListener("abort", () => {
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
	// The time limit bounds the transition, not the restoration of a late iframe.
	async function prepareHome() {
		await loaded(home);
		if (signal.aborted) return;
		await home.contentDocument?.fonts.ready;
		restoreHome();
		return true;
	}
	const homeReady = prepareHome();

	// Keep the action and picker visible when text grows or safe areas shrink the room.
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
		// A new stand() would cancel the camera move that navigation is awaiting.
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
		pushed = true;
		await navigate(`#${slugs[index]}`);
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
		let timer = 0;
		const stop = () => {
			clearTimeout(timer);
			timer = 0;
			delete leave.dataset.holding;
		};
		inner.addEventListener(
			"keydown",
			(event) => {
				if (!event.isTrusted || event.key !== "Escape" || timer) return;
				leave.dataset.holding = "";
				timer = window.setTimeout(() => {
					stop();
					exitGame();
				}, HOLD);
			},
			true,
		);
		inner.addEventListener(
			"keyup",
			(event) => {
				if (event.key === "Escape") stop();
			},
			true,
		);
		inner.addEventListener("blur", stop);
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
		letGo();
		playing = undefined;
		delete frame.dataset.landed;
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
		if (pushed) history.back();
		else {
			history.replaceState(history.state, "", "/arcade");
			route();
		}
		pushed = false;
	}

	door.exit = async (path) => {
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
		if (signal.aborted) return;
		show(0);
		await room.enter(0);
		home.dataset.landed = "";
		await paints();
	};

	addEventListener("popstate", route, on);
	const letGo = wirePad(pad, () => playing?.frame, signal);
	const fit = () => {
		letGo();
		fitTicket();
		room.resize();
		if (playing) aimDeck(playing.index);
	};
	addEventListener("resize", fit, on);
	addEventListener("blur", letGo, on);
	full.hidden = !document.fullscreenEnabled;
	leave.addEventListener("click", exitGame, on);
	full.addEventListener(
		"click",
		async () => {
			if (document.fullscreenElement) await document.exitFullscreen();
			else await document.documentElement.requestFullscreen?.();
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
			if (!sound.toggleMuted()) sound.murmur();
			syncMute();
		},
		on,
	);
	picks.forEach((pick, index) =>
		pick.addEventListener("click", (event) => go(index, event.detail > 0), on),
	);
	for (const step of [-1, 1])
		root
			.querySelector(`[data-step="${step}"]`)
			?.addEventListener(
				"click",
				(event) =>
					go(at + step, event instanceof MouseEvent && event.detail > 0),
				on,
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
			if (root.dataset.state !== "walking") return;
			if (event.key === "ArrowRight") go(at + 1);
			else if (event.key === "ArrowLeft") go(at - 1);
			else if (event.key === "Escape") go(0);
			else if (event.key === "Enter" || event.key === " ") {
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

	let startX = 0;
	const canvas = find("canvas");
	canvas.addEventListener(
		"pointerdown",
		(event) => {
			startX = event.clientX;
			swiped = false;
		},
		on,
	);
	canvas.addEventListener(
		"pointerup",
		(event) => {
			const moved = event.clientX - startX;
			swiped = Math.abs(moved) > 36;
			if (swiped)
				go(Math.min(slugs.length - 1, Math.max(0, at - Math.sign(moved))));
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
			// Skip the pullback rather than showing a blank page at full size.
			delete home.dataset.landed;
			room.stand(0);
			room.resize();
		}
		await paints();
		if (signal.aborted || leaving) return;
		door.release();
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
		door.release();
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
