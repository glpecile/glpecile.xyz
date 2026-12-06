type Link = { properties?: Record<string, unknown> };
type Context = {
	setProperty: (node: Link, key: string, value: string) => void;
};

const isExternal = (href: unknown, site: string) =>
	typeof href === "string" &&
	/^https?:\/\//.test(href) &&
	new URL(href).origin !== new URL(site).origin;

// Sätteri hast plugin: links that leave the site open in a new tab.
export const externalLinks = (site: string) => ({
	name: "external-links",
	element: {
		filter: ["a"],
		visit(node: Link, ctx: Context) {
			if (!isExternal(node.properties?.href, site)) return;
			ctx.setProperty(node, "target", "_blank");
			ctx.setProperty(node, "rel", "noopener");
		},
	},
});
