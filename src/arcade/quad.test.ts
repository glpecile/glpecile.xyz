import { describe, expect, it } from "bun:test";

import { quadMatrix, type Quad } from "./quad";

const project = (matrix: string, x: number, y: number) => {
	const m = matrix.slice(9, -1).split(",").map(Number);
	const w = m[3] * x + m[7] * y + m[15];
	return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
};

describe("quadMatrix", () => {
	it("is the identity for the box itself", () => {
		const box: Quad = [
			[0, 0],
			[800, 0],
			[800, 600],
			[0, 600],
		];
		expect(quadMatrix(800, 600, box)).toBe(
			"matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)",
		);
	});

	it("puts every corner on its point", () => {
		const quad: Quad = [
			[120, 80],
			[640, 140],
			[600, 420],
			[90, 500],
		];
		const matrix = quadMatrix(1280, 720, quad);
		const corners = [
			[0, 0],
			[1280, 0],
			[1280, 720],
			[0, 720],
		];
		corners.forEach(([x, y], index) => {
			const [px, py] = project(matrix, x, y);
			expect(px).toBeCloseTo(quad[index][0], 2);
			expect(py).toBeCloseTo(quad[index][1], 2);
		});
	});
});
