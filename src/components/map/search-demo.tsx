import * as React from "react";
import { type MapRef, Marker } from "react-map-gl/mapbox";
import {
	labelMapCanvas,
	MapFrame,
	MapTokenGate,
	SiteMap,
} from "@/components/map/map-frame";
import { PlaceSearch } from "@/components/map/place-search";
import type { GeocodeFeature } from "@/lib/geocode";

const initialViewState = {
	longitude: -58.38,
	latitude: -34.6,
	zoom: 11,
};

export function SearchDemo() {
	const mapRef = React.useRef<MapRef>(null);
	const [selected, setSelected] = React.useState<GeocodeFeature | null>(null);

	const selectFeature = (feature: GeocodeFeature) => {
		setSelected(feature);
		mapRef.current?.flyTo({
			center: feature.center,
			zoom: 12,
			duration: 1200,
			curve: 1.4,
			essential: true,
		});
	};

	return (
		<MapTokenGate>
			<MapFrame label="react-map-gl · geocoding search">
				<PlaceSearch
					placeholder="search a city, address, or venue…"
					onSelect={selectFeature}
				/>
				<SiteMap
					ref={mapRef}
					initialViewState={initialViewState}
					onLoad={(event) => labelMapCanvas(event.target, "Geocoding search")}
					style={{ width: "100%", height: 380 }}
				>
					{selected ? (
						<Marker
							longitude={selected.center[0]}
							latitude={selected.center[1]}
							anchor="bottom"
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
			</MapFrame>
		</MapTokenGate>
	);
}
