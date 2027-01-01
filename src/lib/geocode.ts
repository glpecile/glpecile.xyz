import { mapboxToken } from "@/lib/mapbox";

export type GeocodeFeature = {
	id: string;
	place_name: string;
	center: [number, number];
};

type GeocodeResponse = {
	features?: GeocodeFeature[];
};

export const searchPlaces = async (
	query: string,
): Promise<GeocodeFeature[]> => {
	const endpoint = new URL(
		`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`,
	);
	endpoint.searchParams.set("access_token", mapboxToken);
	endpoint.searchParams.set("autocomplete", "true");
	endpoint.searchParams.set("limit", "5");

	try {
		const response = await fetch(endpoint);
		if (!response.ok) return [];
		const json = (await response.json()) as GeocodeResponse;
		return json.features ?? [];
	} catch {
		return [];
	}
};
