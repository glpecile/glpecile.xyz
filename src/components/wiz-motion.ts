// The sprite occupies a 48px square. Coordinates start at the left of the greeting button.
export function createWizMotion(
	button: HTMLButtonElement,
	track: HTMLElement,
	sprite: HTMLElement,
) {
	const desktop = matchMedia("(min-width: 64rem)");
	let x = 0,
		vx = 0,
		targetX = 0;
	let jumped = false;
	let hop: Animation | undefined;
	let frame = 0,
		previous = 0,
		idle = 0,
		release = 0;
	let active = false,
		following = false;
	let direction = 1,
		end = 0,
		limit = 0,
		drop = 0;
	let onFloor = false,
		visible = true;
	let crossing:
		| { start: number; from: number; to: number; down: boolean }
		| undefined;

	let originX = 0,
		originY = 0;

	function measure() {
		const bounds = button.getBoundingClientRect();
		direction = desktop.matches && bounds.left > innerWidth / 2 ? -1 : 1;
		originX = direction === 1 ? bounds.left + 24 : bounds.right - 24;
		originY = bounds.bottom - 17;
		end = bounds.width - 48;
		limit = desktop.matches
			? document.documentElement.clientWidth -
				2 * Math.min(originX, document.documentElement.clientWidth - originX)
			: end;
		drop = innerHeight - bounds.bottom - 5;
	}
	function jump(height: number) {
		if (!active) return false;
		hop?.cancel();
		track.toggleAttribute("data-airborne", true);
		hop = sprite.animate(
			[
				{ transform: "none" },
				{
					transform: "scale(1.1,.85)",
					offset: 0.1,
					easing: "cubic-bezier(.2,.6,.4,1)",
				},
				{
					transform: "translateY(-" + height + "px) rotate(-6deg)",
					offset: 0.46,
					easing: "cubic-bezier(.6,0,.8,.4)",
				},
				{ transform: "none", offset: 0.82 },
				{ transform: "scale(1.1,.86)", offset: 0.89, easing: "ease-out" },
				{ transform: "none" },
			],
			{ duration: 440 },
		);
		hop.addEventListener("finish", () =>
			track.removeAttribute("data-airborne"),
		);
		return true;
	}
	function place(height: number) {
		track.style.translate =
			Math.round(direction === 1 ? x : end - x) +
			"px " +
			Math.round(height) +
			"px";
	}
	function tick(now: number) {
		const down = !onFloor && targetX > end;
		const up = onFloor && targetX <= end;
		if (!crossing && ((down && x >= end - 1) || (up && x <= end + 49))) {
			crossing = { start: now, from: x, to: down ? end + 48 : end, down };
			track.removeAttribute("data-walk");
			track.style.rotate = "0deg";
			track.style.scale = (down ? direction : -direction) < 0 ? "-1 1" : "1 1";
			vx = 0;
		}
		if (crossing) {
			const { start, from, to } = crossing;
			const t = Math.min(1, (now - start) / 420);
			x = from + (to - from) * t;
			place(drop * (crossing.down ? t : 1 - t) - 4 * 46 * t * (1 - t));
			previous = now;
			if (t === 1) {
				onFloor = crossing.down;
				track.toggleAttribute("data-floor", onFloor);
				crossing = undefined;
			}
			frame = requestAnimationFrame(tick);
			return;
		}
		const goal = onFloor ? Math.max(end + 48, targetX) : Math.min(end, targetX);

		const dt = Math.max(0, Math.min((now - previous) / 1000, 0.05));
		previous = now;
		const speed = following ? 14 : 6;
		const maxSpeed = following ? 540 : 138;
		const steps = Math.max(1, Math.ceil(dt * 120));
		const step = dt / steps;
		for (let i = 0; i < steps; i++) {
			vx += ((goal - x) * speed * speed - 1.85 * speed * vx) * step;
			vx = Math.max(-maxSpeed, Math.min(maxSpeed, vx));
			x = Math.max(0, Math.min(limit, x + vx * step));
		}
		const moving = Math.abs(vx);
		const settled = !down && !up && moving < 2 && Math.abs(goal - x) < 0.5;
		if (settled) {
			x = goal;
			vx = 0;
		}
		if (Math.abs(vx) > 6)
			track.style.scale = direction * vx < 0 ? "-1 1" : "1 1";
		place(onFloor ? drop : 0);
		track.style.rotate =
			Math.max(-7, Math.min(7, (direction * vx) / 55)) + "deg";
		track.toggleAttribute("data-walk", moving > 15);
		frame = settled ? 0 : requestAnimationFrame(tick);
		if (settled) wander();
	}
	function move(toX: number) {
		targetX = toX;

		if (frame) return;
		previous = performance.now();
		frame = requestAnimationFrame(tick);
	}
	function wander() {
		clearTimeout(idle);
		if (!active || following || frame || !visible || document.hidden) return;
		idle = window.setTimeout(() => {
			move(x < limit / 2 ? limit : 0);
		}, 2500);
	}
	function leave() {
		clearTimeout(release);
		if (!following) return;
		following = false;
		jumped = false;
		move(x <= end + 24 ? Math.min(x, end) : Math.max(end + 48, x));
		wander();
	}
	function approach(event: PointerEvent) {
		if (!active || document.hidden) return;
		const isTouch = event.pointerType !== "mouse";
		if (isTouch && event.type !== "pointerdown") return;
		const key =
			event.target instanceof Element
				? event.target.closest<HTMLElement>("[data-wiz] .floor button")
				: null;
		if (!desktop.matches) {
			if (
				!key &&
				!(event.target instanceof Node && button.contains(event.target))
			)
				return leave();
			measure();
		}
		const dx =
			direction *
			((key
				? key.getBoundingClientRect().left + key.offsetWidth / 2
				: event.clientX) -
				originX);
		const dy = event.clientY - originY - (onFloor ? drop : 0);
		const radius = following ? 210 : 172;
		if (
			!key &&
			Math.hypot(dx - x, dy) > radius &&
			event.clientY < innerHeight - 72
		)
			return leave();
		following = true;
		clearTimeout(idle);
		clearTimeout(release);
		if (isTouch) {
			jumped = false;
			release = window.setTimeout(leave, 1200);
		}
		const to =
			desktop.matches && dx > end + 24
				? Math.max(end + 48, Math.min(limit, dx))
				: Math.max(0, Math.min(end, dx));
		move(to);
		if (dy > -24) jumped = false;
		if (
			!jumped &&
			!crossing &&
			desktop.matches &&
			dy < -44 &&
			Math.abs(dx - x) < 130
		) {
			jumped = true;
			jump(Math.min(54, -dy * 0.65));
		}
	}
	function reset(enabled: boolean) {
		active = enabled;
		following = false;
		clearTimeout(release);
		cancelAnimationFrame(frame);
		frame = 0;
		measure();
		crossing = undefined;
		onFloor = false;
		track.removeAttribute("data-floor");
		x = Math.max(0, Math.min(end, x));
		vx = 0;
		jumped = false;
		hop?.cancel();
		track.removeAttribute("data-airborne");
		place(0);
		track.style.removeProperty("rotate");
		track.style.scale =
			(x > end / 2 ? -direction : direction) < 0 ? "-1 1" : "1 1";
		track.removeAttribute("data-walk");
		wander();
	}
	document.addEventListener("pointermove", approach, { passive: true });
	document.addEventListener("pointerdown", approach, { passive: true });
	document.documentElement.addEventListener("pointerleave", leave);
	window.addEventListener("blur", leave);
	window.addEventListener("resize", () => reset(active));
	document.addEventListener("visibilitychange", wander);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		wander();
	}).observe(button);
	return { reset, wander, jump };
}
