import anilist from "@/assets/blog/shinobu/anilist.svg";
import hardcover from "@/assets/blog/shinobu/hardcover.svg";
import letterboxd from "@/assets/blog/shinobu/letterboxd.svg";
import serializd from "@/assets/blog/shinobu/serializd.png";
import simkl from "@/assets/blog/shinobu/simkl.png";
import trakt from "@/assets/blog/shinobu/trakt.svg";

export { default as shinobu } from "@/assets/blog/shinobu/shinobu.png";

export const trackers = [
	{ name: "Simkl", icon: simkl },
	{ name: "Trakt", icon: trakt },
	{ name: "AniList", icon: anilist },
	{ name: "Letterboxd", icon: letterboxd },
	{ name: "Serializd", icon: serializd },
	{ name: "Hardcover", icon: hardcover },
];

export const iconOf = (name: string) =>
	trackers.find((tracker) => tracker.name === name)?.icon.src;
