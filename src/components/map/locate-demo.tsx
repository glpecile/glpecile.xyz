import * as React from "react";
import { GeolocateControl, type MapRef, Marker } from "react-map-gl/mapbox";
import {
	labelMapCanvas,
	MapFrame,
	MapTokenGate,
	SiteMap,
} from "@/components/map/map-frame";

const initialViewState = {
	longitude: -58.38,
	latitude: -34.6,
	zoom: 11,
};

type LocatingState = "idle" | "prompted" | "located" | "denied";

export function LocateDemo() {
	const mapRef = React.useRef<MapRef>(null);
	const [state, setState] = React.useState<LocatingState>("idle");
	const [position, setPosition] = React.useState<{
		longitude: number;
		latitude: number;
	} | null>(null);

	return (
		<MapTokenGate>
			<MapFrame label="react-map-gl · GeolocateControl">
				<SiteMap
					ref={mapRef}
					initialViewState={initialViewState}
					onLoad={(event) => labelMapCanvas(event.target, "Geolocation")}
					style={{ width: "100%", height: 380 }}
				>
					<GeolocateControl
						positionOptions={{ enableHighAccuracy: true }}
						trackUserLocation
						onGeolocate={(event) => {
							setState("located");
							setPosition({
								longitude: event.coords.longitude,
								latitude: event.coords.latitude,
							});
						}}
						onError={() => setState("denied")}
					/>
					{position ? (
						<Marker
							longitude={position.longitude}
							latitude={position.latitude}
							anchor="center"
						>
							<span
								aria-hidden="true"
								className="font-mono text-base leading-none text-[hsl(var(--link))]"
							>
								●
							</span>
						</Marker>
					) : null}
				</SiteMap>
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 font-mono text-xs text-tone-soft">
					<span>
						state:{" "}
						<code className="text-tone-mid">
							{state === "idle"
								? "idle"
								: state === "prompted"
									? "awaiting permission"
									: state === "located"
										? "located"
										: "permission denied"}
						</code>
					</span>
					<span className="text-tone-faint">
						use the crosshair control on the map to locate yourself
					</span>
				</div>
			</MapFrame>
		</MapTokenGate>
	);
}
