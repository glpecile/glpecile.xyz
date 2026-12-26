export type Point = readonly [x: number, y: number];
export type Quad = readonly [Point, Point, Point, Point];

/**
 * CSS `matrix3d()` that maps a `w` by `h` box, with its origin at the top left,
 * onto four screen points: top left, top right, bottom right, bottom left.
 */
export function quadMatrix(w: number, h: number, quad: Quad): string {
	const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
	const sx = x0 - x1 + x2 - x3;
	const sy = y0 - y1 + y2 - y3;
	const dx1 = x1 - x2;
	const dx2 = x3 - x2;
	const dy1 = y1 - y2;
	const dy2 = y3 - y2;
	const det = dx1 * dy2 - dx2 * dy1;
	const g = (sx * dy2 - dx2 * sy) / det;
	const i = (dx1 * sy - sx * dy1) / det;

	const m = [
		(x1 - x0 + g * x1) / w,
		(y1 - y0 + g * y1) / w,
		0,
		g / w,
		(x3 - x0 + i * x3) / h,
		(y3 - y0 + i * y3) / h,
		0,
		i / h,
		0,
		0,
		1,
		0,
		x0,
		y0,
		0,
		1,
	];
	return `matrix3d(${m.map((n) => Number(n.toFixed(9))).join(",")})`;
}
