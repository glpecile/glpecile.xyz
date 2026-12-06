import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

import cloudflare from "@astrojs/cloudflare";
import mdx from "@astrojs/mdx";
import { satteri } from "@astrojs/markdown-satteri";

import react from "@astrojs/react";

import { externalLinks } from "./src/lib/external-links.ts";

const site = "https://glpecile.xyz";

export default defineConfig({
	site,

	// The projects collection was merged into the blog; keep old URLs alive.
	redirects: {
		"/projects": "/blog",
		"/projects/[slug]": "/blog/[slug]",
	},

	image: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "a.ltrbxd.com",
			},
		],
	},

	markdown: {
		processor: satteri({ hastPlugins: [externalLinks(site)] }),
		shikiConfig: {
			defaultColor: false,
			themes: {
				light: "catppuccin-latte",
				dark: "catppuccin-mocha",
			},
		},
	},

	vite: {
		plugins: [tailwindcss()],
	},

	// Inline all CSS into each page. Firefox paints before an external
	// stylesheet lands on a hard refresh, which showed a flash of unstyled
	// content; with no external stylesheet there is nothing to wait for.
	build: {
		inlineStylesheets: "always",
	},

	// Compile-time image service: remote images are downloaded and
	// optimized at build time into static /_astro assets. The site is
	// fully prerendered, so there is no runtime /_image endpoint.
	adapter: cloudflare({ imageService: "compile" }),
	integrations: [mdx(), react()],
});
