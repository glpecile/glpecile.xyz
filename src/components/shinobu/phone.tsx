import type { ReactNode } from "react";

import bakemonogatari from "@/assets/blog/shinobu/covers/bakemonogatari.jpg";

import { Morph } from "./demo";
import { iconOf } from "./trackers";

export const STAGE = 440;
export const targets = ["AniList", "Simkl", "Serializd"];

// A phone at half size, drawn with the site's tokens.
// `className` replaces the outline color, e.g. to tint it per version.
export function Phone({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			aria-hidden="true"
			className={`relative mx-auto w-[13.5rem] overflow-hidden rounded-[2rem] border bg-background transition-colors duration-300 select-none ${className ?? "border-border"}`}
			style={{ height: STAGE }}
		>
			{children}
		</div>
	);
}

export function UpNext({
	episode = 3,
	tapped = false,
}: {
	episode?: number;
	tapped?: boolean;
}) {
	return (
		<div className="grid gap-3 p-4 pt-10">
			<p className="m-0 text-[0.8rem] font-[575] text-tone-strong">Up Next</p>
			<div className="flex gap-3 rounded-xl border border-border bg-card p-2.5">
				<img
					src={bakemonogatari.src}
					alt=""
					draggable={false}
					className="m-0 h-[4.5rem] w-12 shrink-0 rounded-md object-cover"
				/>
				<div className="grid min-w-0 content-between">
					<div className="grid gap-0.5">
						<p className="m-0 text-xs font-[575] text-tone-strong">
							Bakemonogatari
						</p>
						<p className="m-0 text-[0.7rem] text-tone-soft">
							<Morph>{`Episode ${episode}`}</Morph>
						</p>
					</div>
					<Press tapped={tapped}>
						<span className="inline-block rounded-full bg-primary px-3 py-1 text-[0.7rem] font-[575] text-primary-foreground">
							Log
						</span>
					</Press>
				</div>
			</div>
			{[0, 1].map((i) => (
				<div
					key={i}
					className="flex gap-3 rounded-xl border border-border p-2.5 opacity-50"
				>
					<div className="h-[4.5rem] w-12 rounded-md bg-muted" />
					<div className="grid content-start gap-1.5">
						<div className="h-2.5 w-20 rounded-[4px] bg-muted" />
						<div className="h-2 w-12 rounded-[4px] bg-muted" />
					</div>
				</div>
			))}
		</div>
	);
}

type LogSheetBodyProps = {
	picked?: (name: string) => boolean;
	tappedRow?: string;
	tappedButton?: boolean;
	logging?: boolean;
	report?: boolean;
};

// The inside of Shinobu's log sheet, from the handle to the log button.
export function LogSheetBody({
	picked = () => true,
	tappedRow,
	tappedButton = false,
	logging = false,
	report = false,
}: LogSheetBodyProps) {
	return (
		<>
			<div className="mx-auto mb-3 h-1 w-9 rounded-full bg-tone-faint/40" />
			<div className="flex items-center justify-between">
				<p className="m-0 text-[0.85rem] font-[575] text-tone-strong">
					Log episode 3
				</p>
				<span className="grid size-5 place-items-center rounded-full bg-muted text-[0.6rem] text-tone-soft">
					{report ? "✓" : "✕"}
				</span>
			</div>
			<p className="m-0 mt-0.5 text-[0.7rem] text-tone-soft">
				Mayoi Snail, Part 1
			</p>
			<div className="relative mt-4">
				<p className="m-0 mb-1.5 text-[0.7rem] font-[575] text-tone-mid">
					Write to
				</p>
				<div className="overflow-hidden rounded-xl border border-border">
					{targets.map((name) => (
						<Press key={name} tapped={tappedRow === name} block>
							<div
								className={`flex items-center gap-2 border-b border-border px-3 py-2 transition-colors duration-200 last:border-b-0 ${picked(name) ? "bg-link/8" : ""}`}
							>
								<img
									src={iconOf(name)}
									alt=""
									draggable={false}
									className="m-0 size-3.5"
								/>
								<span className="flex-1 text-[0.7rem] font-[575] text-tone-strong">
									{name}
								</span>
								<Check on={picked(name)} />
							</div>
						</Press>
					))}
				</div>
				<p className="m-0 mt-2 flex justify-between text-[0.7rem] text-tone-soft">
					<span>Watched on</span>
					<span className="text-tone-strong">Today</span>
				</p>
				<div
					className={`absolute inset-0 grid content-start gap-2 bg-card transition-opacity duration-200 ${report ? "opacity-100" : "pointer-events-none opacity-0"}`}
				>
					<p className="m-0 text-[0.7rem] text-tone-mid">
						Logged to AniList and Simkl.
					</p>
					{targets.slice(0, 2).map((name) => (
						<p
							key={name}
							className="m-0 flex items-center gap-2 text-[0.7rem] text-tone-strong"
						>
							<img
								src={iconOf(name)}
								alt=""
								draggable={false}
								className="m-0 size-3.5"
							/>
							<span className="flex-1">{name}</span>
							<span className="text-link">✓</span>
						</p>
					))}
				</div>
			</div>
			<Press tapped={tappedButton} block>
				<div
					className={`mt-4 rounded-full bg-primary py-2 text-center text-xs font-[575] text-primary-foreground transition-opacity duration-200 ${report ? "opacity-0" : ""}`}
				>
					<Morph>{logging ? "Logging…" : "Log episode 3"}</Morph>
				</div>
			</Press>
		</>
	);
}

type PressProps = { tapped: boolean; block?: boolean; children: ReactNode };

// Presses like a finger did it: a quick scale and a ring that fades out.
export function Press({ tapped, block = false, children }: PressProps) {
	return (
		<span
			className={`relative transition-transform duration-150 ease-(--ease-reveal) ${block ? "block" : "inline-block self-start"} ${tapped ? "scale-[0.97]" : ""}`}
		>
			{children}
			{tapped && <TapRing />}
		</span>
	);
}

export function TapRing() {
	return (
		<span
			className="pointer-events-none absolute top-1/2 left-1/2 -mt-5 -ml-5 size-10 rounded-full bg-tone-strong/30 motion-reduce:hidden"
			style={{ animation: "demo-tap 450ms ease-out both" }}
		/>
	);
}

function Check({ on }: { on: boolean }) {
	return (
		<span
			className={`grid size-3.5 place-items-center rounded-full border text-[0.5rem] transition-colors duration-200 ${on ? "border-link bg-link text-background" : "border-tone-faint/60 text-transparent"}`}
		>
			✓
		</span>
	);
}

export function Toast({ shown }: { shown: boolean }) {
	return (
		<div
			className="absolute inset-x-3 top-3 rounded-xl border border-border bg-card px-3 py-2 shadow-[0_4px_16px_hsl(var(--tone-strong)/0.08)] transition-transform duration-400 ease-(--ease-reveal) motion-reduce:transition-none"
			style={{ transform: shown ? "translateY(0)" : "translateY(-140%)" }}
		>
			<p className="m-0 text-[0.75rem] font-[575] text-tone-strong">Logged</p>
			<p className="m-0 text-[0.7rem] text-tone-soft">AniList, Simkl</p>
		</div>
	);
}
