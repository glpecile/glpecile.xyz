import type { APIRoute } from "astro";

import { markdownContentType, renderArcadeMarkdown } from "@/lib/llms";

export const prerender = true;

export const GET: APIRoute = () =>
	new Response(renderArcadeMarkdown(), {
		headers: {
			"Content-Type": markdownContentType,
		},
	});
