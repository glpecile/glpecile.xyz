import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "bun:test";

import { MapFrame, SiteMap } from "./map-frame";

describe("map frame", () => {
	it("server-renders inert controls and a sized box without a map", () => {
		const html = renderToStaticMarkup(
			<MapFrame label="demo">
				<SiteMap style={{ height: 380 }} />
				<button type="button">Petra</button>
			</MapFrame>,
		);
		expect(html).toMatch(/<div inert=""[^>]*>.*<button/);
		expect(html).toContain("height:380px");
		expect(html).toContain(">loading…<");
		expect(html).not.toContain("mapbox://");
	});
});
