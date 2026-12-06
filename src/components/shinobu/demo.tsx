import {
	createContext,
	use,
	useState,
	type ComponentProps,
	type ReactNode,
} from "react";

import { TextMorph } from "torph/react";

import { icons } from "@/lib/icons";
import { textMorphOptions } from "@/lib/text-morph";

export const reducedMotion = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type DemoContextValue = {
	playing: boolean;
	setPlaying: (playing: boolean) => void;
	setHeld: (held: boolean) => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);

function useDemo() {
	const context = use(DemoContext);
	if (!context) throw new Error("Demo parts must be inside <Demo>.");
	return context;
}

type RootProps = Omit<ComponentProps<"figure">, "children"> & {
	label: string;
	children: ReactNode;
	// Controlled: pass `playing` with `onPlayingChange`. Uncontrolled: leave
	// `playing` out.
	playing?: boolean;
	onPlayingChange?: (playing: boolean) => void;
};

// A bordered figure with a mono caption. Its parts share whether the demo
// is playing.
function Root({
	label,
	children,
	playing,
	onPlayingChange,
	className = "",
	...props
}: RootProps) {
	const [own, setOwn] = useState(() => !reducedMotion());
	const [held, setHeld] = useState(false);
	const value = playing ?? own;
	const setPlaying = (next: boolean) => {
		if (playing === undefined) setOwn(next);
		onPlayingChange?.(next);
	};

	return (
		<figure
			className={`group/demo my-10 overflow-hidden rounded-md border border-border text-sm ${className}`}
			data-held={held || undefined}
			{...props}
		>
			<figcaption className="border-b border-border bg-muted/40 px-3 py-1.5 font-mono text-xs text-tone-soft">
				{label}
			</figcaption>
			<DemoContext value={{ playing: value, setPlaying, setHeld }}>
				<div className="grid grid-cols-[minmax(0,1fr)] gap-5 p-4">
					{children}
				</div>
			</DemoContext>
		</figure>
	);
}

// The row on top: what is happening now, and the play button.
function Header({ className = "", ...props }: ComponentProps<"div">) {
	return (
		<div
			className={`flex flex-col items-start gap-3 sm:flex-row sm:justify-between ${className}`}
			{...props}
		/>
	);
}

type TitleProps = ComponentProps<"div"> & {
	kicker?: ReactNode;
	// Every title the demo can show, so the height holds between steps.
	reserve?: string[];
};

// What is happening now. The kicker morphs; the title fades in when it changes.
function Title({
	kicker,
	reserve = [],
	children,
	className = "",
	...props
}: TitleProps) {
	return (
		<div
			className={`grid min-w-0 justify-items-start gap-1.5 ${className}`}
			{...props}
		>
			{kicker != null && (
				<Morph className="font-mono text-xs font-normal text-tone-soft">
					{kicker}
				</Morph>
			)}
			<Reserve texts={reserve}>
				<Fade className="text-tone-strong">{children}</Fade>
			</Reserve>
		</div>
	);
}

// Holds the height and width of the largest of `texts`, so text that changes
// between steps never moves what is around it. The texts stack in one grid
// cell, hidden, under the live child.
export function Reserve({
	texts,
	children,
}: {
	texts: string[];
	children: ReactNode;
}) {
	return (
		<span className="grid [&>*]:col-start-1 [&>*]:row-start-1">
			{texts.map((text) => (
				<span key={text} aria-hidden="true" className="invisible">
					{text}
				</span>
			))}
			{children}
		</span>
	);
}

// Text that can wrap: it fades in each time it changes.
export function Fade({
	className,
	children,
}: {
	className?: string;
	children: ReactNode;
}) {
	return (
		<span
			key={typeof children === "string" ? children : undefined}
			className={`motion-reduce:[animation-name:demo-fade]! ${className ?? ""}`}
			style={{ animation: "demo-enter 250ms var(--ease-reveal) both" }}
		>
			{children}
		</span>
	);
}

type MorphProps = { className?: string; children: ReactNode };

// TextMorph for a short, single-line string; the node as it is for anything else.
export function Morph({ className, children }: MorphProps) {
	return typeof children === "string" ? (
		<TextMorph {...textMorphOptions} className={className}>
			{children}
		</TextMorph>
	) : (
		<span className={className}>{children}</span>
	);
}

type PlayProps = Omit<ComponentProps<"button">, "onClick" | "children"> & {
	// The current step. With `ms`, the button fills over `ms`, then calls
	// `onDone`. Hovering the demo holds the fill.
	step?: string | number;
	ms?: number;
	onDone?: () => void;
};

function Play({ step, ms, onDone, className = "", ...props }: PlayProps) {
	const { playing, setPlaying } = useDemo();
	return (
		<button
			type="button"
			onClick={() => setPlaying(!playing)}
			className={`relative isolate inline-flex shrink-0 items-center gap-1.5 overflow-hidden rounded-full border border-border px-3 py-1 font-mono text-xs text-tone-mid transition-[color,scale] duration-150 ease-(--ease-reveal) hover:text-tone-strong active:scale-[0.97] ${className}`}
			{...props}
		>
			{ms != null && (
				<span
					key={`${step}-${playing}`}
					aria-hidden="true"
					onAnimationEnd={onDone}
					className="absolute inset-0 -z-10 origin-left bg-link/15 group-data-held/demo:[animation-play-state:paused]!"
					style={
						playing
							? { animation: `demo-timer ${ms}ms linear both` }
							: { transform: "scaleX(0)" }
					}
				/>
			)}
			<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
				<path d={icons[playing ? "pause" : "play"]} />
			</svg>
			{playing ? "pause" : "play"}
		</button>
	);
}

// The stage. A mouse over it holds the step.
function Body({
	className = "",
	onPointerEnter,
	onPointerLeave,
	...props
}: ComponentProps<"div">) {
	const { setHeld } = useDemo();
	return (
		<div
			className={`grid justify-items-stretch gap-3 ${className}`}
			onPointerEnter={(event) => {
				if (event.pointerType === "mouse") setHeld(true);
				onPointerEnter?.(event);
			}}
			onPointerLeave={(event) => {
				setHeld(false);
				onPointerLeave?.(event);
			}}
			{...props}
		/>
	);
}

// Readouts and notes under the stage, grouped tighter than the demo's parts.
function Footer({ className = "", ...props }: ComponentProps<"div">) {
	return (
		<div className={`grid gap-2 text-tone-soft ${className}`} {...props} />
	);
}

// A small aside with an info icon, like "this is an illustration".
function Note({ children, className = "", ...props }: ComponentProps<"p">) {
	return (
		<p
			className={`m-0 flex items-center justify-center gap-1.5 text-xs text-tone-soft ${className}`}
			{...props}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
				<path d={icons.info} />
			</svg>
			{children}
		</p>
	);
}

export const Demo = Object.assign(Root, {
	Header,
	Title,
	Play,
	Body,
	Footer,
	Note,
});
