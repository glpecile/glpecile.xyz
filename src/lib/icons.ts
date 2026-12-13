/** Stroke icons on a 24px grid, one path each. Rendered by `icon.astro`. */
export const icons = {
	auto: "M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 20h8M12 16v4",
	light:
		"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
	dark: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z",
	check: "M5 12.5l4.5 4.5L19 7.5",
	code: "m16 18 6-6-6-6M8 6l-6 6 6 6",
	copy: "M11 9h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM5 15V6a2 2 0 0 1 2-2h9",
	download: "M12 3v12M8 11l4 4 4-4M5 21h14",
	sound: "M11 5 6 9H3v6h3l5 4zM15 9q3 3 0 6m3-9q6 6 0 12",
	muted: "M11 5 6 9H3v6h3l5 4zM16 10l5 5m0-5-5 5",
	corner: "M4 12h14m-5-5 5 5-5 5M21 5v14",
	pause: "M9 5v14M15 5v14",
	play: "M8 5.5v13l10-6.5z",
	x: "M6 6l12 12M18 6 6 18",
	info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16v-4M12 8h.01",
	markdown:
		"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4",
	rss: "M5 11a8 8 0 0 1 8 8M5 4a15 15 0 0 1 15 15M5 19h.01",
	share: "M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7",
} as const;

export type IconName = keyof typeof icons;

export const svg = (name: IconName) =>
	`<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="${icons[name]}"></path></svg>`;

/** Markup for an icon that swaps to a check while an ancestor has `data-copy-state="success"`. */
export const iconSwapHtml = (name: IconName) =>
	`<span class="icon-swap" aria-hidden="true">${svg(name)}${svg("check")}</span>`;
