import {
	createContext,
	use,
	useState,
	useSyncExternalStore,
	type ComponentProps,
	type Dispatch,
	type ReactNode,
	type SetStateAction,
} from "react";
import { default as MapGL } from "react-map-gl/mapbox";

import { useSiteTheme } from "@/components/map/use-site-theme";
import { hasMapboxToken, mapboxToken } from "@/lib/mapbox";

import "mapbox-gl/dist/mapbox-gl.css";

type MapStatus = "loading" | "ready" | "failed";

const statusText: Record<MapStatus, string> = {
	loading: "loading…",
	ready: "",
	failed: "unavailable",
};

const MapContext = createContext<Dispatch<SetStateAction<MapStatus>> | null>(
	null,
);

type MapFrameProps = {
	label: string;
	children: ReactNode;
};

/**
 * Mapbox ships its canvas with tabindex="0" (arrow keys pan, +/- zoom), but
 * audit tools flag a focusable canvas that has no widget role or name. Brand
 * it as a named application so the focus is legitimate and the built-in
 * keyboard controls are announced.
 */
export function labelMapCanvas(
	map: { getCanvas: () => HTMLCanvasElement },
	label: string,
) {
	const canvas = map.getCanvas();
	canvas.setAttribute("role", "application");
	canvas.setAttribute(
		"aria-label",
		`${label} — interactive map. Arrow keys pan, plus and minus zoom.`,
	);
}

/**
 * Thin monospace caption + bordered viewport wrapper used by every map demo on
 * the post. Stays close to the site's code-frame treatment so the interactive
 * demos read as siblings of the inline code blocks rather than dashboard cards.
 * Everything under the caption is inert while its `SiteMap` loads.
 */
export function MapFrame({ label, children }: MapFrameProps) {
	const [status, setStatus] = useState<MapStatus>("loading");
	return (
		<figure className="map-frame my-10 overflow-hidden rounded-md border border-border text-sm">
			<figcaption className="flex justify-between gap-3 border-b border-border bg-muted/40 px-3 py-1.5 font-mono text-xs text-tone-soft">
				{label}
				<span role="status">{statusText[status]}</span>
			</figcaption>
			<div
				inert={status === "loading"}
				className="transition-opacity duration-200 ease-(--ease-reveal) inert:opacity-60"
			>
				<MapContext value={setStatus}>{children}</MapContext>
			</div>
		</figure>
	);
}

type MapTokenGateProps = {
	children: ReactNode;
};

/**
 * Renders a small placeholder instead of the live map when no Mapbox token is
 * configured, so the post stays readable before the author pastes their token.
 */
export function MapTokenGate({ children }: MapTokenGateProps) {
	if (!hasMapboxToken) return null;
	return <>{children}</>;
}

const subscribeNever = () => () => {};

type SiteMapProps = Omit<
	ComponentProps<typeof MapGL>,
	"mapboxAccessToken" | "mapStyle"
>;

/**
 * A map in the site theme, for use inside a `MapFrame`. The server and the
 * hydration pass render a box of the same size; the map mounts after that,
 * with the visitor's theme.
 */
export function SiteMap({ style, onLoad, ...props }: SiteMapProps) {
	const setStatus = use(MapContext);
	if (!setStatus) throw new Error("SiteMap must be inside <MapFrame>.");
	const theme = useSiteTheme();
	const hydrated = useSyncExternalStore(
		subscribeNever,
		() => true,
		() => false,
	);
	return (
		<div className="overflow-hidden bg-muted/40" style={style}>
			{hydrated && (
				<MapGL
					mapboxAccessToken={mapboxToken}
					mapStyle={`mapbox://styles/mapbox/${theme}-v11`}
					attributionControl={false}
					onLoad={(event) => {
						setStatus("ready");
						onLoad?.(event);
					}}
					onError={({ error }) => {
						console.error(error);
						setStatus((status) => (status === "loading" ? "failed" : status));
					}}
					{...props}
				/>
			)}
		</div>
	);
}
