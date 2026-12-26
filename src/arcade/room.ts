import {
	BoxGeometry,
	CanvasTexture,
	Color,
	CylinderGeometry,
	DoubleSide,
	Fog,
	Group,
	HalfFloatType,
	HemisphereLight,
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	NearestFilter,
	type Object3D,
	OrthographicCamera,
	PerspectiveCamera,
	PlaneGeometry,
	PointLight,
	Raycaster,
	RepeatWrapping,
	Scene,
	ShaderMaterial,
	SRGBColorSpace,
	Texture,
	UnsignedByteType,
	Vector2,
	Vector3,
	WebGLRenderer,
	WebGLRenderTarget,
} from "three";

import pixelifyUrl from "@/assets/fonts/pixelify-sans.woff2?url";
import wizUrl from "@/assets/wiz.png?url";

import { buildCabinet, type Cabinet, TOP } from "./cabinet";
import { type Point, type Quad, quadMatrix } from "./quad";

const urls = import.meta.glob<string>("../assets/arcade/*.{webp,png}", {
	eager: true,
	query: "?url",
	import: "default",
});

const images = new Map<string, HTMLImageElement>();
let ready: Promise<void> | undefined;

async function loadImage(name: string, src: string) {
	const image = new Image();
	image.src = src;
	images.set(name, image);
	try {
		await image.decode();
	} catch {
		images.delete(name);
	}
}

async function loadPixelify() {
	try {
		const face = new FontFace("Pixelify Sans", `url(${pixelifyUrl})`, {
			weight: "400 700",
		});
		const loaded = await face.load();
		document.fonts.add(loaded);
	} catch {}
}

/** Fetches and decodes every picture in the room. Safe to call many times. */
export function preload(): Promise<void> {
	ready ??= (async () => {
		await Promise.all([
			loadImage("wiz", wizUrl),
			...Object.entries(urls).map(([path, src]) =>
				loadImage(path.replace(/^.*\/|\.\w+$/g, ""), src),
			),
			loadPixelify(),
		]);
	})();
	return ready;
}

export type Rect = { x: number; y: number; w: number; h: number };

/** Position, yaw and pitch. */
type Pose = [number, number, number, number, number];

type Live = { index: number; element: HTMLElement; rect: Rect };

export type Room = ReturnType<typeof createRoom>;

const SPACING = 1.62;
const FOV = 46;
/** Max camera enter duration in ms. */
const LIMIT = 1500;
const HALF = Math.tan(((FOV / 2) * Math.PI) / 180);

function paintedTexture(
	w: number,
	h: number,
	paint: (ctx: CanvasRenderingContext2D) => void,
) {
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d");
	if (ctx) paint(ctx);
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	return texture;
}

const coinDoor = () =>
	paintedTexture(256, 320, (ctx) => {
		ctx.fillStyle = "#101218";
		ctx.fillRect(0, 0, 256, 320);
		ctx.fillStyle = "#606777";
		ctx.fillRect(6, 6, 244, 308);
		ctx.fillStyle = "#2c303b";
		ctx.fillRect(10, 10, 236, 300);
		for (const x of [28, 228])
			for (const y of [28, 292]) {
				ctx.fillStyle = "#a3aab6";
				ctx.beginPath();
				ctx.arc(x, y, 6, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = "#17181c";
				ctx.fillRect(x - 4, y - 1, 8, 2);
			}
		for (const x of [48, 152]) {
			ctx.fillStyle = "#11141b";
			ctx.fillRect(x, 44, 56, 98);
			ctx.fillStyle = "#79808b";
			ctx.fillRect(x + 8, 109, 40, 12);
		}
		ctx.fillStyle = "#606777";
		ctx.fillRect(70, 192, 116, 84);
		ctx.fillStyle = "#11141b";
		ctx.fillRect(76, 198, 104, 72);
		ctx.fillStyle = "#343948";
		ctx.fillRect(80, 204, 96, 40);
	});

const granite = () =>
	paintedTexture(256, 256, (ctx) => {
		const tones = ["#525875", "#22263f"];
		for (let i = 0; i < 4; i++) {
			const [x, y] = [i % 2, i >> 1];
			ctx.fillStyle = tones[(x + y) % 2];
			ctx.fillRect(x * 128, y * 128, 128, 128);
		}
		const specks = ["#313553", "#72789b", "#555a72"];
		for (let i = 0; i < 1500; i++) {
			ctx.fillStyle = specks[i % specks.length];
			const size = 1 + Math.random() * 3.4;
			ctx.fillRect(Math.random() * 256, Math.random() * 256, size, size * 0.8);
		}
		ctx.strokeStyle = "#2c2322";
		ctx.lineWidth = 1.5;
		for (const at of [0.5, 128, 255.5]) {
			ctx.strokeRect(at, -2, 0, 260);
			ctx.strokeRect(-2, at, 260, 0);
		}
	});

const seaside = () =>
	paintedTexture(160, 120, (ctx) => {
		const sky = ["#14183a", "#1d2350", "#2c3068", "#4a3d78", "#7a4f7e"];
		sky.forEach((color, i) => {
			ctx.fillStyle = color;
			ctx.fillRect(0, i * 15, 160, 15);
		});
		ctx.fillStyle = "#fff3cf";
		ctx.fillRect(104, 14, 16, 20);
		ctx.fillRect(102, 17, 20, 14);
		for (let i = 0; i < 26; i++)
			ctx.fillRect((i * 53) % 160, (i * 31) % 52, 1, 1);
		ctx.fillStyle = "#101a3c";
		ctx.fillRect(0, 74, 160, 30);
		ctx.fillStyle = "#fff3cf";
		for (let i = 0; i < 9; i++)
			ctx.fillRect(112 - i * 1.6 + (i % 2) * 3, 76 + i * 3, 4 + i * 2, 1);
		ctx.fillStyle = "#c9b07c";
		ctx.fillRect(0, 104, 160, 16);
	});

const insertToken = () =>
	paintedTexture(512, 72, (ctx) => {
		ctx.font = '700 58px "Pixelify Sans", monospace';
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.lineJoin = "round";
		ctx.lineWidth = 12;
		ctx.strokeStyle = "#0a0a12";
		ctx.strokeText("INSERTE FICHA", 256, 38);
		ctx.fillStyle = "#fff7dc";
		ctx.fillText("INSERTE FICHA", 256, 38);
	});

type Options = {
	slugs: readonly string[];
	/** True for people who asked for less motion: every move is a cut. */
	still: boolean;
	/** Where a cabinet's screen lands when the camera goes in. */
	rectOf: (index: number) => Rect;
	/** Edges of the card and the buttons over the room, in CSS pixels. */
	clear: () => { top: number; bottom: number; right: number };
	onPick: (index: number) => void;
	onStep: () => void;
};

export function createRoom(
	canvas: HTMLCanvasElement,
	{ slugs, still, rectOf, clear, onPick, onStep }: Options,
) {
	const renderer = new WebGLRenderer({
		canvas,
		alpha: true,
		antialias: false,
		powerPreference: "high-performance",
	});
	renderer.setPixelRatio(1);
	renderer.outputColorSpace = SRGBColorSpace;

	const scene = new Scene();
	scene.background = new Color(0x101321);
	scene.fog = new Fog(0x101321, 6, 17);
	const camera = new PerspectiveCamera(FOV, 1, 0.02, 40);
	camera.rotation.order = "YXZ";

	const textures = new Map<string, Texture>();
	const art = (name: string) => {
		const known = textures.get(name);
		if (known) return known;
		const texture = new Texture(images.get(name));
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 8;
		texture.needsUpdate = images.has(name);
		textures.set(name, texture);
		return texture;
	};

	const last = (slugs.length - 1) * SPACING;
	const add = (object: Object3D, x: number, y: number, z: number) => {
		object.position.set(x, y, z);
		scene.add(object);
		return object;
	};
	const panel = (w: number, h: number, color: number) =>
		new Mesh(new PlaneGeometry(w, h), new MeshLambertMaterial({ color }));
	const picture = (w: number, h: number, name: string) =>
		new Mesh(
			new PlaneGeometry(w, h),
			new MeshLambertMaterial({ map: art(name) }),
		);

	const length = last + 9;
	const middle = last / 2 + 0.6;
	const back = -0.62;
	const wall = (w: number) => {
		const group = new Group();
		const low = panel(w, 1.3, 0x223457);
		low.position.y = 0.65;
		const stripe = panel(w, 0.07, 0x698def);
		stripe.position.set(0, 1.33, 0.002);
		const high = panel(w, 2.1, 0x454962);
		high.position.y = 2.4;
		const skirt = panel(w, 0.14, 0x2a211f);
		skirt.position.set(0, 0.07, 0.004);
		group.add(low, stripe, high, skirt);
		return group;
	};
	add(wall(length), middle, 0, back);
	const end = add(wall(12), last + 3.1, 0, 3);
	end.rotation.y = -Math.PI / 2;
	const start = add(wall(12), -3.4, 0, 3);
	start.rotation.y = Math.PI / 2;

	const ceiling = panel(length, 9, 0x262841);
	ceiling.rotation.x = Math.PI / 2;
	add(ceiling, middle, 3.3, 3);

	const floorMap = granite();
	floorMap.wrapS = RepeatWrapping;
	floorMap.wrapT = RepeatWrapping;
	floorMap.repeat.set(length / 1.1, 9 / 1.1);
	floorMap.anisotropy = 8;
	const floor = new Mesh(
		new PlaneGeometry(length, 9),
		new MeshLambertMaterial({
			map: floorMap,
			transparent: true,
			opacity: 0.68,
		}),
	);
	floor.rotation.x = -Math.PI / 2;
	add(floor, middle, 0, 3.4);

	const sign = paintedTexture(512, 128, (ctx) => {
		ctx.fillStyle = "#141928";
		ctx.fillRect(0, 0, 512, 128);
		ctx.strokeStyle = "#779cf7";
		ctx.lineWidth = 4;
		ctx.strokeRect(6, 6, 500, 116);
		for (const x of [26, 404]) {
			for (const [i, color] of ["#4666be", "#759af8", "#a5ceff"].entries()) {
				ctx.fillStyle = color;
				ctx.fillRect(x, 48 + i * 14, 82, 8);
			}
		}
		ctx.fillStyle = "#92bcff";
		ctx.font = '700 84px "Pixelify Sans", monospace';
		ctx.textAlign = "center";
		ctx.fillText("arcade", 256, 86, 264);
	});
	textures.set("sign", sign);
	add(picture(3.5, 0.875, "sign"), SPACING * 2.05, 2.78, back + 0.03);
	add(picture(0.56, 0.84, "poster-golpear"), -1.35, 1.9, back + 0.02);
	add(
		picture(0.56, 0.84, "poster-torneo"),
		SPACING * 3.82,
		2.55,
		back + 0.02,
	).rotation.z = 0.03;
	add(
		picture(0.5, 0.75, "poster-fia"),
		SPACING * 4.5,
		2.5,
		back + 0.02,
	).rotation.z = -0.04;

	const seasideMap = seaside();
	textures.set("seaside", seasideMap);
	const window = new Mesh(
		new PlaneGeometry(1.9, 1.3),
		new MeshBasicMaterial({ map: seasideMap, fog: false }),
	);
	window.rotation.y = -Math.PI / 2;
	add(window, last + 3.07, 1.95, 0.75);
	const frameColor = new MeshLambertMaterial({ color: 0x6d4a2e });
	for (const [w, h, y, z] of [
		[0.08, 1.4, 1.95, -0.23],
		[0.08, 1.4, 1.95, 0.75],
		[0.08, 1.4, 1.95, 1.73],
		[2.04, 0.08, 1.28, 0.75],
		[2.04, 0.08, 2.62, 0.75],
	]) {
		const bar = new Mesh(new BoxGeometry(0.05, h, w), frameColor);
		add(bar, last + 3.05, y, z);
	}

	[0.2, 0.5, 0.86].forEach((part, index) => {
		const x = -1 + part * (last + 2);
		const material = new MeshBasicMaterial({ color: 0xf1fff6 });
		add(
			new Mesh(new BoxGeometry(1.5, 0.05, 0.09), material),
			x,
			3.2,
			index % 2 ? 2.1 : 1.3,
		);
		const light = new PointLight(0xc6dbff, 4.2, 9, 1.5);
		add(light, x, 2.95, index % 2 ? 2.1 : 1.4);
	});
	scene.add(new HemisphereLight(0xc4d8e6, 0x5a3c3a, 0.8));

	const fan = new Group();
	const blade = new MeshLambertMaterial({ color: 0x7c5a3b, side: DoubleSide });
	for (let i = 0; i < 4; i++) {
		const arm = new Group();
		const mesh = new Mesh(new BoxGeometry(0.75, 0.015, 0.15), blade);
		mesh.position.x = 0.5;
		mesh.rotation.x = 0.2;
		arm.add(mesh);
		arm.rotation.y = (i * Math.PI) / 2;
		fan.add(arm);
	}
	const hub = new Mesh(new CylinderGeometry(0.09, 0.09, 0.5, 8), blade);
	hub.position.y = 0.2;
	fan.add(hub);
	add(fan, SPACING * 2.6, 2.86, 2.2);

	textures.set("coinDoor", coinDoor());
	const label = insertToken();
	const cabinets: Cabinet[] = slugs.map((slug, index) => {
		const cabinet = buildCabinet(slug, art);
		cabinet.group.position.x = index * SPACING;
		cabinet.uniforms.map.value = art(index ? `cover-${slug}` : "marquee-site");
		cabinet.uniforms.mapAspect.value = index ? 16 / 9 : 2.6;
		cabinet.uniforms.label.value = label;
		cabinet.group.userData.index = index;
		scene.add(cabinet.group);

		const mirror = cabinet.group.clone(true);
		mirror.scale.y = -1;
		scene.add(mirror);
		mirror.traverse((part) => {
			if (part instanceof Mesh && part.material instanceof ShaderMaterial)
				part.material = new MeshBasicMaterial({
					map: cabinet.uniforms.map.value,
				});
		});

		const shade = new Mesh(
			new PlaneGeometry(1.15, 1.1),
			new MeshBasicMaterial({
				color: 0x0a0f0d,
				transparent: true,
				opacity: 0.4,
				depthWrite: false,
			}),
		);
		shade.rotation.x = -Math.PI / 2;
		add(shade, index * SPACING, 0.003, 0);
		return cabinet;
	});

	const wizMap = art("wiz");
	wizMap.magFilter = NearestFilter;
	wizMap.minFilter = NearestFilter;
	wizMap.generateMipmaps = false;
	wizMap.repeat.x = 1 / 7;
	const wiz = new Mesh(
		new PlaneGeometry(0.36, 0.36),
		new MeshBasicMaterial({ map: wizMap, alphaTest: 0.5, side: DoubleSide }),
	);
	const wizY = TOP + 0.13;
	add(wiz, -0.27, wizY, 0.24);
	let hop: { from: number; to: number; at: number } | undefined;
	let cheer = -10;

	const spot = new PointLight(0xffffff, 2.4, 4, 1.5);
	add(spot, 0, 1.75, 1.15);

	const token = new Mesh(
		new CylinderGeometry(0.045, 0.045, 0.01, 14),
		new MeshLambertMaterial({ color: 0xffd34d, emissive: 0x6b4a00 }),
	);
	token.visible = false;
	scene.add(token);
	let toss: {
		from: Vector3;
		to: Vector3;
		at: number;
		done: () => void;
	} | null = null;

	const targetType =
		renderer.extensions.has("EXT_color_buffer_half_float") ||
		renderer.extensions.has("EXT_color_buffer_float")
			? HalfFloatType
			: UnsignedByteType;
	const target = new WebGLRenderTarget(1, 1, {
		type: targetType,
		minFilter: NearestFilter,
		magFilter: NearestFilter,
	});
	const post = new ShaderMaterial({
		depthTest: false,
		depthWrite: false,
		uniforms: { map: { value: target.texture } },
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = vec4(position.xy, 0.0, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			uniform sampler2D map;
			varying vec2 vUv;
			float bayer(vec2 p) {
				p = mod(floor(p), 4.0);
				vec2 a = mod(p, 2.0), b = floor(p / 2.0);
				float lo = a.x * 2.0 + a.y * 3.0 - a.x * a.y * 4.0;
				float hi = b.x * 2.0 + b.y * 3.0 - b.x * b.y * 4.0;
				return (lo * 4.0 + hi + 0.5) / 16.0;
			}
			void main() {
				vec4 texel = texture2D(map, vUv);
				if (texel.a < 0.5) {
					gl_FragColor = texel;
					return;
				}
				vec3 color = texel.rgb;
				color = mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.12);
				color = pow(max(color, 0.0), vec3(1.0 / 2.2));
				float edge = length((vUv - 0.5) * vec2(1.1, 0.9));
				color *= 1.0 - 0.42 * smoothstep(0.35, 0.8, edge);
				color = floor(color * 48.0 + bayer(gl_FragCoord.xy)) / 48.0;
				gl_FragColor = vec4(color, 1.0);
			}`,
	});
	const screenScene = new Scene();
	screenScene.add(new Mesh(new PlaneGeometry(2, 2), post));
	const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

	let width = 1;
	let height = 1;
	let rects: Rect[] = [];
	let at = 0;
	const live = new Map<number, Live>();
	const pose: Pose = [0, 0, 0, 0, 0];
	const speed: Pose = [0, 0, 0, 0, 0];
	let goal: Pose = [0, 0, 0, 0, 0];
	let rate = 5;
	let inside: number | undefined;
	let landed: (() => void) | undefined;
	let resting = false;
	let due = 0;
	let look = { x: 0, y: 0 };
	const sway = { x: 0, y: 0 };
	let raf = 0;
	let previous = performance.now();
	let clock = 0;

	function aim(from: Vector3, to: Vector3): Pose {
		const d = to.clone().sub(from);
		return [
			from.x,
			from.y,
			from.z,
			Math.atan2(-d.x, -d.z),
			Math.atan2(d.y, Math.hypot(d.x, d.z)),
		];
	}
	function standing(index: number): Pose {
		const x = index * SPACING;
		const shape = width / height;
		if (width < 640 && (height >= 500 || height >= width)) return squeezed(x);
		if (shape < 0.85)
			return index === 0
				? aim(new Vector3(-0.9, 1.7, 4.3), new Vector3(0.42, 0.92, 0))
				: aim(new Vector3(x - 0.85, 1.6, 3.55), new Vector3(x + 0.05, 0.86, 0));
		if (height < 500 || width < 900) {
			const from = new Vector3(x - 1.05, 1.6, 2.75);
			const off = (clear().right * 2 * HALF * from.z) / (2 * height);
			return aim(from, new Vector3(x + 0.1 - off, 1.24, 0));
		}
		return index === 0
			? aim(new Vector3(-1.75, 1.62, 3.35), new Vector3(1.5, 1.28, 0))
			: aim(new Vector3(x - 1.25, 1.56, 2.6), new Vector3(x + 0.12, 1.2, 0));
	}
	function squeezed(x: number): Pose {
		const { top, bottom } = clear();
		const [low, high] = [0.8, 2.28];
		const unit = Math.max(
			(high - low) / Math.max(1, bottom - top),
			1.12 / Math.max(1, width),
		);
		const distance = (height * unit) / (2 * HALF);
		const from = new Vector3(x - distance * 0.3, 1.75, 0.3 + distance * 0.95);
		const view = aim(from, new Vector3(x + 0.04, (low + high) / 2, 0.3));
		view[4] -= Math.atan(((height / 2 - (top + bottom) / 2) * unit) / distance);
		return view;
	}
	function facing(index: number): Pose {
		const { screen, group } = cabinets[index];
		const rect = rects[index];
		const unit = screen.scale.x / rect.w;
		const distance = (height * unit) / (2 * HALF);
		group.updateWorldMatrix(true, true);
		const spotAt = new Vector3(
			-(rect.x + rect.w / 2 - width / 2) * unit,
			(rect.y + rect.h / 2 - height / 2) * unit,
			distance,
		)
			.applyQuaternion(screen.quaternion)
			.add(screen.position);
		group.localToWorld(spotAt);
		return [spotAt.x, spotAt.y, spotAt.z, group.rotation.y, screen.rotation.x];
	}

	const corner = new Vector3();
	function project(index: number): Quad {
		const { screen } = cabinets[index];
		const points = [
			[-0.5, 0.5],
			[0.5, 0.5],
			[0.5, -0.5],
			[-0.5, -0.5],
		].map(([x, y]): Point => {
			corner.set(x, y, 0).applyMatrix4(screen.matrixWorld).project(camera);
			return [((corner.x + 1) / 2) * width, ((1 - corner.y) / 2) * height];
		});
		return points as unknown as Quad;
	}

	function draw() {
		for (const { index, element, rect } of live.values()) {
			if (resting && inside === index) {
				element.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
				continue;
			}
			element.style.transform = quadMatrix(rect.w, rect.h, project(index));
		}
		renderer.setRenderTarget(target);
		renderer.render(scene, camera);
		renderer.setRenderTarget(null);
		renderer.render(screenScene, flat);
	}

	function moveCamera(dt: number) {
		if (inside !== undefined) rate = Math.min(16, rate + dt * 12);
		let error = 0;
		for (let i = 0; i < 5; i++) {
			const away = pose[i] - goal[i];
			const drift = speed[i] + rate * away;
			const decay = Math.exp(-rate * dt);
			pose[i] = goal[i] + (away + drift * dt) * decay;
			speed[i] = (speed[i] - rate * drift * dt) * decay;
			error = Math.max(error, Math.abs(pose[i] - goal[i]));
		}
		const free = inside === undefined ? 1 : 0;
		const follow = 1 - Math.exp(-(inside !== undefined ? 12 : 6) * dt);
		sway.x += (look.x * free - sway.x) * follow;
		sway.y += (look.y * free - sway.y) * follow;
		const settled =
			error < 0.0006 && Math.abs(sway.x) + Math.abs(sway.y) < 0.002;
		if (inside !== undefined && (settled || performance.now() > due)) rest();
		camera.position.set(pose[0], pose[1], pose[2]);
		camera.rotation.set(pose[4] - sway.y * 0.035, pose[3] - sway.x * 0.06, 0);
		camera.updateMatrixWorld();
	}

	function rest() {
		if (inside === undefined) return;
		goal.forEach((value, i) => {
			pose[i] = value;
			speed[i] = 0;
		});
		sway.x = 0;
		sway.y = 0;
		resting = true;
		landed?.();
		landed = undefined;
	}

	function animate(dt: number) {
		const now = clock;
		cabinets.forEach((cabinet, index) => {
			const { uniforms } = cabinet;
			uniforms.time.value = now + index * 1.7;
			const on = uniforms.power.value < 1;
			if (on)
				uniforms.power.value = Math.min(1, uniforms.power.value + dt * 3.2);
			if (!still || dt === 0) cabinet.update(now + index, index === at ? 1 : 0);
			if (live.has(index)) {
				const near = facing(index);
				const gap = Math.hypot(
					pose[0] - near[0],
					pose[1] - near[1],
					pose[2] - near[2],
				);
				uniforms.away.value = Math.min(1, gap * 1.4);
			}
		});
		if (!still) fan.rotation.y = now * 1.9;

		spot.position.x +=
			(at * SPACING - spot.position.x) * (1 - Math.exp(-6 * dt));
		spot.color.setHex(cabinets[at].trim);

		if (hop) {
			const t = Math.min(1, (now - hop.at) / 0.55);
			wiz.position.x = hop.from + (hop.to - hop.from) * t;
			wiz.position.y = wizY + Math.sin(t * Math.PI) * 0.42;
			wiz.scale.x = hop.to < hop.from ? -1 : 1;
			wizMap.offset.x = 5 / 7;
			if (t === 1) hop = undefined;
		} else {
			wiz.position.y = wizY;
			const step = still ? 0 : Math.floor(now * 2.4) % 4;
			wizMap.offset.x = (now - cheer < 1.4 ? 6 : [0, 1, 0, 2][step]) / 7;
		}
		wiz.rotation.y = pose[3] * 0.8;

		if (toss) {
			const t = Math.min(1, (now - toss.at) / 0.3);
			token.position.lerpVectors(toss.from, toss.to, t);
			token.position.y += Math.sin(t * Math.PI) * 0.22;
			token.rotation.set(Math.PI / 2, 0, now * 18);
			if (t === 1) {
				token.visible = false;
				const { done } = toss;
				toss = null;
				done();
			}
		}
	}

	function frame(now: number) {
		raf = requestAnimationFrame(frame);
		const dt = Math.max(0, Math.min(0.12, (now - previous) / 1000));
		previous = now;
		clock += dt;
		moveCamera(dt);
		animate(dt);
		draw();
		if (resting) stop();
	}
	function run() {
		if (raf) return;
		previous = performance.now();
		raf = requestAnimationFrame(frame);
	}
	function stop() {
		cancelAnimationFrame(raf);
		raf = 0;
	}

	function go(next: Pose, speedOfMove: number) {
		goal = next;
		rate = speedOfMove;
		resting = false;
		if (still) {
			next.forEach((value, i) => {
				pose[i] = value;
				speed[i] = 0;
			});
		}
		run();
	}

	function resize() {
		width = canvas.clientWidth;
		height = canvas.clientHeight;
		rects = slugs.map((_, index) => rectOf(index));
		const pixel = Math.max(1, Math.sqrt((width * height) / 560000));
		const [w, h] = [Math.ceil(width / pixel), Math.ceil(height / pixel)];
		renderer.setSize(w, h, false);
		target.setSize(w, h);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		cabinets.forEach((cabinet, index) => {
			const { w: rw, h: rh } = rects[index];
			const shape = rw / rh;
			cabinet.resize(shape);
			if (!index) return;
			const tall = shape < 1;
			const { map, mapAspect } = cabinet.uniforms;
			map.value = art(`${tall ? "side" : "cover"}-${cabinet.slug}`);
			mapAspect.value = tall ? 2 / 3 : 16 / 9;
		});
		for (const item of live.values()) {
			item.rect = rects[item.index];
			item.element.style.width = `${item.rect.w}px`;
			item.element.style.height = `${item.rect.h}px`;
		}
		const wasResting = resting;
		goal = inside === undefined ? standing(at) : facing(inside);
		goal.forEach((value, i) => {
			pose[i] = value;
			speed[i] = 0;
		});
		if (wasResting) {
			resting = true;
			moveCamera(0);
			draw();
		} else run();
	}

	const raycaster = new Raycaster();
	function pick(x: number, y: number) {
		raycaster.setFromCamera(
			new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2),
			camera,
		);
		const hit = raycaster.intersectObjects(
			cabinets.map((cabinet) => cabinet.group),
		)[0];
		let part: Object3D | null = hit?.object ?? null;
		while (part && part.userData.index === undefined) part = part.parent;
		return part ? Number(part.userData.index) : undefined;
	}
	let grip = 0;
	let gripping = false;
	const point = (event: PointerEvent) => {
		if (still) return;
		if (event.pointerType !== "mouse") {
			if (!gripping) return;
			look = { x: ((grip - event.clientX) / width) * 5, y: 0 };
			return;
		}
		look = {
			x: (event.clientX / width) * 2 - 1,
			y: (event.clientY / height) * 2 - 1,
		};
		canvas.style.cursor =
			pick(event.clientX, event.clientY) === undefined ? "" : "pointer";
	};
	const hold = (event: PointerEvent) => {
		grip = event.clientX;
		if (event.pointerType !== "mouse") gripping = true;
	};
	const drop = (event: PointerEvent) => {
		if (event.pointerType !== "mouse") {
			gripping = false;
			look = { x: 0, y: 0 };
		}
	};
	const click = (event: MouseEvent) => {
		const index = pick(event.clientX, event.clientY);
		if (index !== undefined) onPick(index);
	};
	canvas.addEventListener("pointerdown", hold);
	canvas.addEventListener("pointermove", point);
	canvas.addEventListener("pointerup", drop);
	canvas.addEventListener("pointercancel", drop);
	canvas.addEventListener("click", click);

	return {
		resize,
		/** Puts a live element behind the glass of a cabinet. */
		attach(index: number, element: HTMLElement) {
			const rect = rects[index];
			element.style.width = `${rect.w}px`;
			element.style.height = `${rect.h}px`;
			live.set(index, { index, element, rect });
			const { uniforms } = cabinets[index];
			uniforms.live.value = 1;
			if (index) uniforms.power.value = still ? 1 : 0;
		},
		detach(index: number, element: HTMLElement) {
			if (live.get(index)?.element !== element) return;
			live.delete(index);
			const { uniforms } = cabinets[index];
			uniforms.live.value = 0;
			uniforms.away.value = 1;
			uniforms.power.value = still ? 1 : 0;
		},
		/** Walks to a cabinet. */
		stand(index: number, slow = false, cut = false) {
			if (index !== at) {
				hop =
					still || cut
						? undefined
						: {
								from: wiz.position.x,
								to: index * SPACING - 0.27,
								at: clock,
							};
				if (still || cut) wiz.position.x = index * SPACING - 0.27;
				onStep();
			}
			at = index;
			inside = undefined;
			landed = undefined;
			const next = standing(index);
			go(next, slow ? 3.6 : 10);
			if (cut) {
				next.forEach((value, i) => {
					pose[i] = value;
					speed[i] = 0;
				});
				moveCamera(0);
				animate(0);
				draw();
			}
		},
		/** Moves in until the screen covers its rectangle. */
		enter(index: number, cut = false): Promise<void> {
			at = index;
			inside = index;
			due = performance.now() + LIMIT;
			return new Promise((resolve) => {
				landed = resolve;
				go(facing(index), index ? 12 : 6.5);
				if (cut || still) {
					rest();
					moveCamera(0);
					animate(0);
					draw();
				}
			});
		},
		/** Throws a token in the slot of a cabinet. */
		insert(index: number): Promise<void> {
			cheer = clock + 0.4;
			if (still) return Promise.resolve();
			return new Promise((done) => {
				const to = new Vector3();
				cabinets[index].slot.getWorldPosition(to);
				const from = camera.localToWorld(new Vector3(0.12, -0.34, -0.7));
				token.visible = true;
				toss = { from, to, at: clock, done };
			});
		},
		dispose() {
			stop();
			canvas.removeEventListener("pointerdown", hold);
			canvas.removeEventListener("pointermove", point);
			canvas.removeEventListener("pointerup", drop);
			canvas.removeEventListener("pointercancel", drop);
			canvas.removeEventListener("click", click);
			for (const root of [scene, screenScene])
				root.traverse((part) => {
					if (!(part instanceof Mesh)) return;
					part.geometry.dispose();
					for (const material of [part.material].flat()) material.dispose();
				});
			for (const texture of textures.values()) texture.dispose();
			floorMap.dispose();
			label.dispose();
			target.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
