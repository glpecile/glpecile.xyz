import type { ReactNode } from "react";

type Option<T extends string> = { id: T; label: string };

type DemoFrameProps = {
	label: string;
	children: ReactNode;
};

// Mono caption over a bordered viewport, like the map post's frames.
export function DemoFrame({ label, children }: DemoFrameProps) {
	return (
		<figure className="group/demo my-10 overflow-hidden rounded-md border border-border text-sm">
			<figcaption className="border-b border-border bg-muted/40 px-3 py-1.5 font-mono text-xs text-tone-soft">
				{label}
			</figcaption>
			{children}
		</figure>
	);
}

type ChoicesProps<T extends string> = {
	label: string;
	options: Option<T>[];
	value: T;
	onChange: (value: T) => void;
};

export function Choices<T extends string>({
	label,
	options,
	value,
	onChange,
}: ChoicesProps<T>) {
	return (
		<div role="group" aria-label={label} className="flex flex-wrap gap-2">
			{options.map((option) => (
				<button
					key={option.id}
					type="button"
					aria-pressed={option.id === value}
					onClick={() => onChange(option.id)}
					className="rounded-full border border-border px-3 py-1 font-mono text-xs text-tone-mid transition-[color,border-color,scale] duration-150 ease-(--ease-reveal) hover:text-tone-strong active:scale-[0.97] aria-pressed:border-link/60 aria-pressed:text-link"
				>
					{option.label}
				</button>
			))}
		</div>
	);
}

export const reducedMotion = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type PlayButtonProps = {
	playing: boolean;
	onToggle: () => void;
	// The current step: it fills the button over `ms`, then calls `onDone`.
	// Leave them out for a plain toggle.
	step?: string | number;
	ms?: number;
	onDone?: () => void;
};

// Pause and play, with the step's time filling the pill. Hovering the demo
// holds the fill.
export function PlayButton({
	playing,
	onToggle,
	step,
	ms,
	onDone,
}: PlayButtonProps) {
	return (
		<button
			type="button"
			onClick={onToggle}
			className="relative isolate shrink-0 overflow-hidden rounded-full border border-border px-3 py-1 font-mono text-xs text-tone-mid transition-[color,scale] duration-150 ease-(--ease-reveal) hover:text-tone-strong active:scale-[0.97]"
		>
			{ms != null && (
				<span
					key={`${step}-${playing}`}
					aria-hidden="true"
					onAnimationEnd={onDone}
					className="absolute inset-0 -z-10 origin-left bg-link/15 group-hover/demo:[animation-play-state:paused]"
					style={
						playing
							? { animation: `demo-timer ${ms}ms linear both` }
							: { transform: "scaleX(0)" }
					}
				/>
			)}
			{playing ? "pause" : "play"}
		</button>
	);
}
