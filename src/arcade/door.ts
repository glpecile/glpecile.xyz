import { coin } from "./sound";
import { token } from "./token";

type Door = {
	/** Page on the screen of the first cabinet. */
	from: string;
	scroll: number;
	/** The next arcade page starts inside that screen and pulls back. */
	pull: boolean;
	/** Set by the arcade: moves into the first screen, with `path` on it. */
	exit: ((path: string, signal: AbortSignal) => Promise<void>) | undefined;
	/** Drops the frozen picture of the old page. */
	release: () => void;
	transition: ViewTransition | undefined;
};

const shared = globalThis as typeof globalThis & { arcadeDoor?: Door };
const first = !shared.arcadeDoor;

/** What the site and the arcade share while a visitor goes from one to the other. */
export const door: Door = (shared.arcadeDoor ??= {
	from: "/",
	scroll: 0,
	pull: false,
	exit: undefined,
	release() {
		const { transition } = door;
		door.transition = undefined;
		transition?.skipTransition();
		delete document.documentElement.dataset.door;
	},
	transition: undefined,
});

const isArcade = (url: URL) => url.pathname.replace(/\/+$/, "") === "/arcade";
const safePath = (url: URL) => {
	const path = url.pathname + url.search;
	return /^\/(?!\/)/.test(path) ? path : "/";
};
const calm = () =>
	matchMedia("(prefers-reduced-motion: reduce)").matches ||
	sessionFlag() === "true";
const sessionFlag = () => {
	try {
		return sessionStorage.getItem("glpecile-shortcut-nav");
	} catch {
		return null;
	}
};

async function dropToken(source: Element | undefined, signal: AbortSignal) {
	const seat = source?.querySelector("[data-token]") ?? source;
	const box = seat?.getBoundingClientRect();
	const size = 44;
	const x = box ? box.left + box.width / 2 : innerWidth / 2;
	const y = box ? box.top + box.height / 2 : 0;
	const element = document.createElement("div");
	element.setAttribute("aria-hidden", "true");
	element.innerHTML = token;
	element.style.cssText = `position:fixed;z-index:60;pointer-events:none;width:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`;
	document.body.append(element);
	const hiddenSeat =
		seat instanceof HTMLElement && seat.dataset.token !== undefined
			? seat
			: undefined;
	if (hiddenSeat) hiddenSeat.style.visibility = "hidden";
	coin();
	const fall = innerHeight - y + size;
	const anim = element.animate(
		[
			{
				transform: "perspective(240px) translateY(0px) rotateY(0deg) scale(.6)",
				easing: "cubic-bezier(.2,.7,.4,1)",
			},
			{
				transform:
					"perspective(240px) translateY(-46px) rotateY(540deg) scale(1)",
				offset: 0.36,
				easing: "cubic-bezier(.6,0,.9,.6)",
			},
			{
				transform: `perspective(240px) translateY(${fall}px) rotateY(1260deg) scale(1)`,
			},
		],
		{ duration: 520, fill: "forwards" },
	);
	const onAbort = () => anim.cancel();
	signal.addEventListener("abort", onAbort, { once: true });
	if (hiddenSeat)
		signal.addEventListener(
			"abort",
			() => {
				hiddenSeat.style.visibility = "";
			},
			{ once: true },
		);
	try {
		await anim.finished;
	} finally {
		signal.removeEventListener("abort", onAbort);
		element.remove();
	}
}

async function quietly(work: Promise<unknown> | undefined) {
	try {
		await work;
	} catch {}
}

async function warm() {
	const { preload } = await import("./room");
	await preload();
}

const thrifty = () =>
	(navigator as Navigator & { connection?: { saveData?: boolean } }).connection
		?.saveData === true;

const arcadeLink = (target: EventTarget | null) =>
	target instanceof Element &&
	target.closest<HTMLAnchorElement>("a[href]")?.pathname === "/arcade";

function listen() {
	for (const type of ["pointerdown", "mouseover", "focusin"] as const)
		document.addEventListener(
			type,
			(event) => {
				if (arcadeLink(event.target)) void quietly(warm());
			},
			{ passive: true },
		);

	const seen = new IntersectionObserver((entries) => {
		if (!entries.some((entry) => entry.isIntersecting)) return;
		seen.disconnect();
		void quietly(warm());
	});

	document.addEventListener("astro:page-load", () => {
		seen.disconnect();
		if (thrifty()) return;
		document
			.querySelectorAll("[data-token]")
			.forEach((element) => seen.observe(element));
	});

	document.addEventListener("astro:before-preparation", (event) => {
		const { from, to, sourceElement } = event;
		const root = document.documentElement;
		const load = event.loader;

		if (isArcade(to) && !isArcade(from)) {
			door.from = safePath(from);
			door.scroll = scrollY;
			door.pull = !calm();
			event.loader = async () => {
				const room = quietly(warm());
				const drop = door.pull
					? quietly(dropToken(sourceElement, event.signal))
					: undefined;
				await Promise.all([load(), room, drop]);
				if (event.signal.aborted) return;
				if (door.pull) root.dataset.door = "in";
			};
		} else if (isArcade(from) && !isArcade(to) && door.exit && !calm()) {
			const { exit } = door;
			const target = safePath(to);
			event.loader = async () => {
				await Promise.all([load(), quietly(exit(target, event.signal))]);
				if (event.signal.aborted) return;
				root.dataset.door = "out";
				try {
					sessionStorage.setItem("glpecile-shortcut-nav", "true");
				} catch {}
			};
		}
	});

	document.addEventListener("astro:before-swap", (event) => {
		if (isArcade(event.from) && safePath(event.to) === door.from) {
			const top = door.scroll;
			document.addEventListener(
				"astro:after-swap",
				() => scrollTo({ top, behavior: "instant" }),
				{ once: true },
			);
		}
		const { door: way } = document.documentElement.dataset;
		if (!way) return;
		event.newDocument.documentElement.dataset.door = way;
		door.transition = event.viewTransition;
		void quietly(event.viewTransition.ready);
		setTimeout(() => {
			if (door.transition === event.viewTransition) door.release();
		}, 4000);
	});

	document.addEventListener("astro:after-swap", () => {
		if (document.documentElement.dataset.door !== "out") return;
		const { transition } = door;
		dispatchEvent(new Event("resize"));
		setTimeout(() => {
			if (door.transition === transition) door.release();
		}, 160);
	});
}

if (first && !window.frameElement) listen();
