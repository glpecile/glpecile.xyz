import { useState } from "react";

import { DemoFrame, PlayButton, reducedMotion } from "./demo-frame";
import { LogSheetBody, Phone, Toast, UpNext } from "./phone";

// One loop of logging an episode, the way the app does it.
const steps = [
	{ ms: 700, caption: "Up Next has the episode you are on." },
	{ ms: 350, caption: "Tap Log." },
	{ ms: 1000, caption: "A sheet asks where the log goes." },
	{ ms: 800, caption: "Skip a tracker for this one." },
	{ ms: 350, caption: "Log it." },
	{ ms: 600, caption: "Every write goes out at once." },
	{ ms: 1200, caption: "Each tracker reports on its own." },
	{ ms: 1600, caption: "Up Next moves on to episode 4." },
];

const OPEN = 2;
const SKIP = 3;
const CONFIRM = 4;
const LOGGING = 5;
const REPORT = 6;
const DONE = 7;

const skipped = "Serializd";

export function LogSheetDemo() {
	const [step, setStep] = useState(() => (reducedMotion() ? OPEN : 0));
	const [playing, setPlaying] = useState(() => !reducedMotion());
	const open = step >= OPEN && step < DONE;

	return (
		<DemoFrame label="shinobu's log sheet">
			<div className="grid gap-3 p-4">
				<Phone>
					<UpNext episode={step >= DONE ? 4 : 3} tapped={step === 1} />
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
						<LogSheetBody
							picked={(name) => name !== skipped || step < SKIP || step >= DONE}
							tappedRow={step === SKIP ? skipped : undefined}
							tappedButton={step === CONFIRM}
							logging={step === LOGGING}
							report={step === REPORT}
						/>
					</div>
				</Phone>
				<div className="flex items-center justify-between gap-3">
					<p className="m-0 text-tone-soft">{steps[step].caption}</p>
					<PlayButton
						playing={playing}
						onToggle={() => setPlaying(!playing)}
						step={step}
						ms={steps[step].ms}
						onDone={() => setStep((step + 1) % steps.length)}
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
