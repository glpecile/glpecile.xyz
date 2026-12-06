import { useState, type ReactNode } from "react";

import { DemoFrame, PlayButton, reducedMotion, Timer } from "./demo-frame";
import { iconOf } from "./trackers";

// One loop of logging an episode, the way the app does it.
const steps = [
	{ ms: 1100, caption: "Up Next has the episode you are on." },
	{ ms: 450, caption: "Tap Log." },
	{ ms: 1500, caption: "A sheet asks where the log goes." },
	{ ms: 1100, caption: "Skip a tracker for this one." },
	{ ms: 450, caption: "Log it." },
	{ ms: 900, caption: "Every write goes out at once." },
	{ ms: 1700, caption: "Each tracker reports on its own." },
	{ ms: 2400, caption: "Up Next moves on to episode 4." },
];

const OPEN = 2;
const SKIP = 3;
const CONFIRM = 4;
const LOGGING = 5;
const REPORT = 6;
const DONE = 7;

const targets = ["AniList", "Simkl", "Trakt", "Serializd"];
const skipped = "Serializd";

const STAGE = 440;

export function LogSheetDemo() {
	const [step, setStep] = useState(() => (reducedMotion() ? OPEN : 0));
	const [playing, setPlaying] = useState(() => !reducedMotion());
	const open = step >= OPEN && step < DONE;
	const picked = (name: string) =>
		name !== skipped || step < SKIP || step >= DONE;
	const episode = step >= DONE ? 4 : 3;

	return (
		<DemoFrame label="shinobu's log sheet">
			<div className="grid gap-3 p-4">
				<div
					className="relative mx-auto w-[13.5rem] overflow-hidden rounded-[2rem] border border-border bg-background"
					style={{ height: STAGE }}
					aria-hidden="true"
				>
					<div className="grid gap-3 p-4 pt-10">
						<p className="m-0 text-[0.8rem] font-[575] text-tone-strong">
							Up Next
						</p>
						<div className="flex gap-3 rounded-xl border border-border bg-card p-2.5">
							<div className="h-[4.5rem] w-12 shrink-0 rounded-md bg-muted" />
							<div className="grid min-w-0 content-between">
								<div className="grid gap-0.5">
									<p className="m-0 text-xs font-[575] text-tone-strong">
										Bakemonogatari
									</p>
									<p
										key={episode}
										className="m-0 text-[0.7rem] text-tone-soft motion-reduce:animate-none!"
										style={{ animation: "demo-enter 250ms ease-out both" }}
									>
										Episode {episode}
									</p>
								</div>
								<Press tapped={step === 1}>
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

					<div
						className={`absolute inset-0 bg-black/40 transition-opacity duration-300 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
					/>

					<Toast shown={step === DONE} />

					<div
						className="absolute inset-x-0 bottom-0 rounded-t-[1.25rem] border border-b-0 border-border bg-card px-4 pt-2 pb-5 transition-transform motion-reduce:transition-none"
						style={{
							transform: open ? "translateY(0)" : "translateY(105%)",
							transitionDuration: open ? "500ms" : "300ms",
							transitionTimingFunction: open
								? "cubic-bezier(0.32, 0.72, 0, 1)"
								: "cubic-bezier(0.23, 1, 0.32, 1)",
						}}
					>
						<div className="mx-auto mb-3 h-1 w-9 rounded-full bg-tone-faint/40" />
						<div className="flex items-center justify-between">
							<p className="m-0 text-[0.85rem] font-[575] text-tone-strong">
								Log episode 3
							</p>
							<span className="grid size-5 place-items-center rounded-full bg-muted text-[0.6rem] text-tone-soft">
								{step === REPORT ? "✓" : "✕"}
							</span>
						</div>
						<p className="m-0 mt-0.5 text-[0.7rem] text-tone-soft">
							Mayoi Snail, Part 1
						</p>
						<div className="relative mt-3">
							<p className="m-0 mb-1.5 text-[0.7rem] font-[575] text-tone-mid">
								Write to
							</p>
							<div className="overflow-hidden rounded-xl border border-border">
								{targets.map((name) => (
									<Press
										key={name}
										tapped={step === SKIP && name === skipped}
										block
									>
										<div
											className={`flex items-center gap-2 border-b border-border px-3 py-2 transition-colors duration-200 last:border-b-0 ${picked(name) ? "bg-link/8" : ""}`}
										>
											<img src={iconOf(name)} alt="" className="m-0 size-3.5" />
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
								className={`absolute inset-0 grid content-start gap-2 bg-card transition-opacity duration-200 ${step === REPORT ? "opacity-100" : "pointer-events-none opacity-0"}`}
							>
								<p className="m-0 text-[0.7rem] text-tone-mid">
									Logged to AniList, Simkl and Trakt.
								</p>
								{targets.slice(0, 3).map((name) => (
									<p
										key={name}
										className="m-0 flex items-center gap-2 text-[0.7rem] text-tone-strong"
									>
										<img src={iconOf(name)} alt="" className="m-0 size-3.5" />
										<span className="flex-1">{name}</span>
										<span className="text-link">✓</span>
									</p>
								))}
							</div>
						</div>
						<Press tapped={step === CONFIRM} block>
							<div
								className={`mt-3 rounded-full bg-primary py-2 text-center text-xs font-[575] text-primary-foreground transition-opacity duration-200 ${step === REPORT ? "opacity-0" : ""}`}
							>
								{step === LOGGING ? "Logging…" : "Log episode 3"}
							</div>
						</Press>
					</div>
				</div>
				<div className="flex items-center justify-between gap-3">
					<p className="m-0 text-tone-soft">{steps[step].caption}</p>
					<PlayButton playing={playing} onToggle={() => setPlaying(!playing)} />
				</div>
				<div className="h-0.5 overflow-hidden rounded-full bg-muted">
					<Timer
						key={`${step}-${playing}`}
						ms={steps[step].ms}
						playing={playing}
						onDone={() => setStep((step + 1) % steps.length)}
						className="h-full bg-link/60"
					/>
				</div>
				<p className="sr-only">
					Tap Log on an episode, and a sheet lists the trackers that take it.
					Turn one off, log, and each tracker reports its own result.
				</p>
			</div>
		</DemoFrame>
	);
}

type PressProps = { tapped: boolean; block?: boolean; children: ReactNode };

// Presses like a finger did it: a quick scale and a ring that fades out.
function Press({ tapped, block = false, children }: PressProps) {
	return (
		<span
			className={`relative transition-transform duration-150 ease-(--ease-reveal) ${block ? "block" : "inline-block self-start"} ${tapped ? "scale-[0.97]" : ""}`}
		>
			{children}
			{tapped && (
				<span
					className="pointer-events-none absolute top-1/2 left-1/2 -mt-5 -ml-5 size-10 rounded-full bg-tone-strong/30 motion-reduce:hidden"
					style={{ animation: "demo-tap 450ms ease-out both" }}
				/>
			)}
		</span>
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

function Toast({ shown }: { shown: boolean }) {
	return (
		<div
			className="absolute inset-x-3 top-3 rounded-xl border border-border bg-card px-3 py-2 shadow-[0_4px_16px_hsl(var(--tone-strong)/0.08)] transition-transform duration-400 ease-(--ease-reveal) motion-reduce:transition-none"
			style={{ transform: shown ? "translateY(0)" : "translateY(-140%)" }}
		>
			<p className="m-0 text-[0.75rem] font-[575] text-tone-strong">Logged</p>
			<p className="m-0 text-[0.7rem] text-tone-soft">AniList, Simkl, Trakt</p>
		</div>
	);
}
