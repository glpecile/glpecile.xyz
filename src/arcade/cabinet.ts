import {
	BoxGeometry,
	type BufferGeometry,
	Color,
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	MeshPhongMaterial,
	NearestFilter,
	NoBlending,
	PlaneGeometry,
	ShaderMaterial,
	Shape,
	SphereGeometry,
	type Texture,
	TorusGeometry,
	Vector2,
} from "three";

export const WIDTH = 0.86;
export const TOP = 1.96;

/** Side silhouette, back to front and up: [z, y] in metres. */
const profile = [
	[-0.42, 0],
	[0.34, 0],
	[0.34, 0.78],
	[0.5, 0.84],
	[0.5, 0.9],
	[0.24, 0.98],
	[0.13, 1.57],
	[0.37, 1.6],
	[0.37, 1.91],
	[0.3, TOP],
	[-0.42, TOP],
] as const;

type Paint = {
	body: number;
	trim: number;
	ink: number;
	buttons: readonly number[];
};

const paints: Record<string, Paint> = {
	site: {
		body: 0x0b52e0,
		trim: 0xf6f7f9,
		ink: 0x121317,
		buttons: [0xf6f7f9, 0x74a1fb, 0xf6f7f9],
	},
	piopio: {
		body: 0x34757c,
		trim: 0xffe552,
		ink: 0x211b39,
		buttons: [0xff4c54, 0xffe552, 0xabe5c5],
	},
	reconocer: {
		body: 0x241c4a,
		trim: 0xff4f7b,
		ink: 0x14102a,
		buttons: [0xffc93c, 0x3fd0e8, 0xff4f7b],
	},
	toast: {
		body: 0x1f4a52,
		trim: 0xe8893a,
		ink: 0x10222a,
		buttons: [0xe8893a, 0xf3e6c8, 0xe8893a],
	},
	seis: {
		body: 0x5a1a1e,
		trim: 0xd9a441,
		ink: 0x1a0c0d,
		buttons: [0xd9a441, 0xefe0bd, 0x1f4d3a],
	},
	escalera: {
		body: 0xb9a3e6,
		trim: 0xffc48a,
		ink: 0x3b2a5c,
		buttons: [0xffc48a, 0x7fb59a, 0xfaf7ff],
	},
};

const lambert = (color: number) => new MeshLambertMaterial({ color });
const glow = (color: number) => new MeshBasicMaterial({ color });

const box = (
	size: [number, number, number],
	at: [number, number, number],
	material: MeshLambertMaterial | MeshBasicMaterial,
) => {
	const mesh = new Mesh(new BoxGeometry(...size), material);
	mesh.position.set(...at);
	return mesh;
};

/** A panel between two profile points, set back from the side boards. */
function strip(
	from: readonly [number, number],
	to: readonly [number, number],
	material: MeshLambertMaterial | MeshBasicMaterial,
) {
	const dz = to[0] - from[0];
	const dy = to[1] - from[1];
	const length = Math.hypot(dz, dy);
	const mesh = new Mesh(new PlaneGeometry(WIDTH - 0.04, length), material);
	mesh.rotation.x = Math.atan2(dz, dy);
	mesh.position.set(0, (from[1] + to[1]) / 2, (from[0] + to[0]) / 2);

	return mesh;
}

const [screenLow, screenHigh] = [profile[5], profile[6]];
const screenLean = Math.atan2(
	screenHigh[0] - screenLow[0],
	screenHigh[1] - screenLow[1],
);

export type ScreenUniforms = {
	map: { value: Texture | null };
	label: { value: Texture | null };
	mapAspect: { value: number };
	aspect: { value: number };
	time: { value: number };
	/** 1 cuts a hole in the canvas, so the live page behind it shows. */
	live: { value: number };
	/** 0 is a dark tube, 1 is a full picture. */
	power: { value: number };
	/** 1 across the room, 0 when the screen fills the view. */
	away: { value: number };
	ink: { value: Color };
};

function screenMaterial(ink: number) {
	const uniforms: ScreenUniforms = {
		map: { value: null },
		label: { value: null },
		mapAspect: { value: 16 / 9 },
		aspect: { value: 16 / 9 },
		time: { value: 0 },
		live: { value: 0 },
		power: { value: 1 },
		away: { value: 1 },
		ink: { value: new Color(ink) },
	};
	return new ShaderMaterial({
		uniforms,
		blending: NoBlending,
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			uniform sampler2D map, label;
			uniform float mapAspect, aspect, time, live, power, away;
			uniform vec3 ink;
			varying vec2 vUv;
			void main() {
				vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
				float r = 0.06 * away;
				vec2 q = abs(p) - vec2(aspect, 1.0) * 0.5 + r;
				float open = step(abs(vUv.y - 0.5) * 2.0, max(power, 0.012));
				open *= step(0.002, power);
				if (length(max(q, 0.0)) > r || open < 0.5) {
					gl_FragColor = vec4(ink * 0.12, 1.0);
					return;
				}
				float shine = smoothstep(0.1, 0.0, abs(p.x * 0.8 + p.y * 0.5 + 0.12) - 0.1);
				shine *= 0.055 * away;
				vec3 flash = vec3(1.0 - smoothstep(0.0, 0.7, power));
				if (live > 0.5) {
					gl_FragColor = vec4(vec3(shine) + flash, max(shine, flash.r));
					return;
				}
				vec2 fit = aspect > mapAspect
					? vec2(1.0, mapAspect / aspect)
					: vec2(aspect / mapAspect, 1.0);
				vec2 st = (vUv - 0.5) * fit + 0.5;
				vec3 color = texture2D(map, st).rgb;
				float size = min(1.0, aspect * 0.92);
				vec2 at = vec2(p.x / size + 0.5, (p.y + 0.44) / (0.14 * size));
				if (at.y > 0.0 && at.y < 1.0 && at.x > 0.0 && at.x < 1.0) {
					vec4 text = texture2D(label, at);
					color = mix(color, text.rgb, text.a * step(0.45, fract(time * 0.8)));
				}
				color *= 0.97 + 0.03 * sin(time * 40.0);
				color *= 1.0 - 0.35 * dot(vUv - 0.5, vUv - 0.5);
				gl_FragColor = vec4(color * 1.15 + shine + flash, 1.0);
			}`,
	});
}

type Topper = (time: number, chosen: number) => void;

const toppers: Record<string, (group: Group, art: ArtLoader) => Topper> = {
	piopio(group, art) {
		const map = art("piopio");
		map.magFilter = NearestFilter;
		map.minFilter = NearestFilter;
		map.generateMipmaps = false;
		map.repeat.set(1 / 4, 1);
		const duck = new Mesh(
			new PlaneGeometry(0.36, 0.36),
			new MeshBasicMaterial({ map, alphaTest: 0.5, side: DoubleSide }),
		);
		duck.position.y = 0.18;
		group.add(duck);
		return (time) => {
			const blink = time % 3.1 < 0.14;
			map.offset.x = (blink ? 2 : Math.floor(time * 3) % 2) / 4;
		};
	},
	reconocer(group) {
		const trains = [0xffc93c, 0xff4f7b].map((color, index) => {
			const train = new Group();
			train.add(box([0.34, 0.15, 0.13], [0, 0.1, 0], lambert(color)));
			train.add(box([0.36, 0.03, 0.15], [0, 0.02, 0], lambert(0x14102a)));
			for (const x of [-0.11, 0, 0.11])
				train.add(box([0.07, 0.06, 0.135], [x, 0.12, 0], glow(0xbdf3ff)));
			train.position.z = index ? 0.12 : -0.06;
			group.add(train);
			return train;
		});
		return (time) => {
			const x = Math.sin(time * 0.7) * 0.07;
			trains[0].position.x = x;
			trains[1].position.x = -x;
		};
	},
	toast(group) {
		const chrome = lambert(0xc3ccd2);
		group.add(box([0.36, 0.2, 0.2], [0, 0.12, 0], chrome));
		group.add(box([0.3, 0.01, 0.12], [0, 0.222, 0], lambert(0x10151b)));
		const lever = box([0.03, 0.03, 0.05], [0.2, 0.16, 0], lambert(0x10151b));
		group.add(lever);
		const crust = lambert(0x8a4a22);
		const crumb = lambert(0xe8a95a);
		const slices = [-0.03, 0.03].map((z) => {
			const slice = new Group();
			slice.add(box([0.19, 0.17, 0.028], [0, 0, 0], crust));
			slice.add(box([0.155, 0.135, 0.032], [0, 0, 0], crumb));
			slice.position.z = z;
			group.add(slice);
			return slice;
		});
		return (time, chosen) => {
			const beat = time % 2.4;
			const hop = Math.max(0, Math.sin(Math.min(beat * 4, Math.PI)));
			slices.forEach((slice, index) => {
				slice.position.y = 0.2 + chosen * hop * (index ? 0.34 : 0.24);
				slice.rotation.z = chosen * hop * (index ? 0.5 : -0.35);
			});
			lever.position.y = 0.1 + 0.06 * (chosen ? hop : 0);
		};
	},
	seis(group) {
		const ring = new Group();
		const gold = lambert(0xe0ad4c);
		ring.add(new Mesh(new TorusGeometry(0.16, 0.022, 6, 24), gold));
		for (let i = 0; i < 6; i++) {
			const ball = new Mesh(new SphereGeometry(0.036, 8, 6), glow(0xffd98a));
			const angle = (i / 6) * Math.PI * 2;
			ball.position.set(Math.cos(angle) * 0.16, Math.sin(angle) * 0.16, 0);
			ring.add(ball);
		}
		ring.position.y = 0.24;
		group.add(ring);
		return (time, chosen) => {
			ring.rotation.set(0.25, time * (0.6 + chosen), time * 0.4);
		};
	},
	escalera(group) {
		const white = lambert(0xfaf7ff);
		for (let i = 0; i < 5; i++)
			group.add(
				box(
					[0.075, 0.05 * (i + 1), 0.16],
					[-0.17 + i * 0.075, 0.025 * (i + 1), 0],
					white,
				),
			);
		group.add(box([0.1, 0.2, 0.03], [0.16, 0.35, -0.05], lambert(0x5b3f8c)));
		group.add(box([0.07, 0.17, 0.034], [0.16, 0.34, -0.05], glow(0xffe2b8)));
		const door = new Group();
		door.add(box([0.075, 0.17, 0.012], [0.037, 0, 0], lambert(0xffc48a)));
		door.position.set(0.125, 0.34, -0.028);
		group.add(door);
		return (time, chosen) => {
			const ajar = 0.5 + 0.5 * Math.sin(time * 1.3);
			door.rotation.y = -0.25 - chosen * ajar * 1.4;
		};
	},
};

export type ArtLoader = (name: string) => Texture;

export type Cabinet = {
	slug: string;
	group: Group;
	/** Unit plane. Its scale is the size of the picture in metres. */
	screen: Mesh<PlaneGeometry, ShaderMaterial>;
	uniforms: ScreenUniforms;
	trim: number;
	slot: Mesh;
	update: Topper;
	resize: (aspect: number) => void;
};

function sideGeometry(flip: boolean): BufferGeometry {
	const shape = new Shape(profile.map(([z, y]) => new Vector2(z, y)));
	const geometry = new ExtrudeGeometry(shape, {
		depth: 0.028,
		bevelThickness: 0.004,
		bevelSize: 0.004,
		bevelSegments: 2,
	});
	const uv = geometry.getAttribute("uv");
	const at = geometry.getAttribute("position");
	for (let i = 0; i < uv.count; i++) {
		const u = (at.getX(i) + 0.42) / 0.92;
		uv.setXY(i, flip ? 1 - u : u, at.getY(i) / TOP);
	}
	geometry.rotateY(-Math.PI / 2);
	return geometry;
}

export function buildCabinet(slug: string, art: ArtLoader): Cabinet {
	const paint = paints[slug];
	const group = new Group();
	const body = lambert(paint.body);
	const ink = lambert(paint.ink);
	const trim = lambert(paint.trim);

	const side = new MeshLambertMaterial({ map: art(`side-${slug}`) });
	const left = new Mesh(sideGeometry(false), [side, trim]);
	left.position.x = -WIDTH / 2 + 0.028;
	const right = new Mesh(sideGeometry(true), [side, trim]);
	right.position.x = WIDTH / 2;
	group.add(left, right);

	// Adjacent faces share their inset corners so the joints stay closed at oblique angles.
	const faces = [
		[0.315, 0],
		[0.315, 0.76],
		[0.475, 0.82],
		[0.475, 0.88],
		[0.215, 0.96],
		[0.099, 1.59],
		[0.358, 1.6],
		[0.358, 1.91],
		profile[9],
		profile[10],
	] as const;
	const marquee = new MeshBasicMaterial({ map: art(`marquee-${slug}`) });
	[body, ink, trim, ink, ink, ink, marquee, body, body].forEach(
		(material, index) => {
			group.add(strip(faces[index], faces[index + 1], material));
		},
	);

	group.add(box([WIDTH - 0.05, 1.8, 0.42], [0, 1, -0.17], ink));

	const steel = lambert(0x929aa7);
	const door = new Mesh(
		new PlaneGeometry(0.32, 0.4),
		new MeshLambertMaterial({ map: art("coinDoor") }),
	);
	door.position.set(0, 0.39, 0.323);
	group.add(door);
	const lamp = glow(0xff893d);
	function coinSlot(x: number) {
		const light = box([0.048, 0.056, 0.012], [x, 0.5, 0.33], lamp);
		group.add(light, box([0.009, 0.037, 0.006], [x, 0.5, 0.338], ink));
		return light;
	}
	const slot = coinSlot(-0.065);
	coinSlot(0.065);
	group.add(box([WIDTH - 0.05, 0.06, 0.024], [0, 0.04, 0.32], ink));
	for (const y of [1.6, 1.91])
		group.add(box([WIDTH - 0.05, 0.018, 0.024], [0, y, 0.36], ink));

	const deck = new Group();
	deck.position.set(0, 0.92, 0.345);
	deck.rotation.x = Math.atan2(0.08, 0.26);
	const glossy = (color: number) =>
		new MeshPhongMaterial({ color, shininess: 28, specular: 0x9a9a9a });
	const collar = new CylinderGeometry(0.039, 0.045, 0.012, 20);
	const socket = new Mesh(collar, body);
	socket.position.set(-0.24, 0.006, 0);
	deck.add(socket);
	const stick = new Mesh(new CylinderGeometry(0.009, 0.009, 0.09, 6), steel);
	stick.position.set(-0.24, 0.045, 0);
	const knob = new Mesh(
		new SphereGeometry(0.035, 20, 14),
		glossy(paint.buttons[0]),
	);
	knob.position.set(-0.24, 0.1, 0);
	deck.add(stick, knob);
	paint.buttons.forEach((color, index) => {
		const button = new Mesh(
			new CylinderGeometry(0.027, 0.032, 0.018, 20),
			glossy(color),
		);
		const ring = new Mesh(collar, body);
		ring.position.set(0.06 + index * 0.095, 0.006, index % 2 ? -0.03 : 0.01);
		button.position.copy(ring.position);
		button.position.y = 0.02;
		deck.add(ring, button);
	});
	group.add(deck);

	const material = screenMaterial(paint.ink);
	const uniforms = material.uniforms as ScreenUniforms;
	const screen = new Mesh(new PlaneGeometry(1, 1), material);
	screen.rotation.x = screenLean;
	screen.position.set(
		0,
		(screenLow[1] + screenHigh[1]) / 2,
		(screenLow[0] + screenHigh[0]) / 2,
	);
	screen.translateZ(-0.018);
	group.add(screen);
	const frame = new Mesh(new PlaneGeometry(1, 1), trim);
	frame.rotation.copy(screen.rotation);
	frame.position.copy(screen.position);
	frame.translateZ(-0.004);
	group.add(frame);

	const top = new Group();
	top.position.set(0.2, TOP, -0.05);
	const update = toppers[slug]?.(top, art) ?? (() => {});
	group.add(top);

	return {
		slug,
		group,
		screen,
		uniforms,
		trim: paint.trim,
		slot,
		update,
		resize(aspect) {
			const w = Math.min(0.74, 0.52 * aspect);
			screen.scale.set(w, w / aspect, 1);
			frame.scale.set(w + 0.022, w / aspect + 0.022, 1);
			uniforms.aspect.value = aspect;
		},
	};
}
