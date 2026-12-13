import type { ComponentProps } from "react";

import { icons } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { siteConfig } from "#config/site";

type Theme = (typeof siteConfig.shortcuts.theme)[number]["theme"];

/** Segmented pill with a thumb that follows `data-theme-preference`. Fill it with `ThemeSwitch.Option`s. */
function ThemeSwitch({
	className,
	children,
	...props
}: ComponentProps<"span">) {
	return (
		<span
			className={cn(
				"relative inline-grid grid-cols-3 rounded-full bg-muted p-0.5",
				className,
			)}
			{...props}
		>
			<span
				aria-hidden="true"
				className="theme-thumb absolute inset-y-0.5 left-0.5 w-[calc((100%-0.25rem)/3)] rounded-full bg-card in-data-[instant=true]:transition-none"
			/>
			{children}
		</span>
	);
}

type OptionProps = ComponentProps<"button"> & {
	theme: Theme;
	shortcut: string;
};

/** One theme button. Children are a `ThemeSwitch.Icon`, a text label, or both. */
function Option({ theme, shortcut, className, ...props }: OptionProps) {
	return (
		<button
			type="button"
			data-theme-option={theme}
			data-theme-shortcut={shortcut}
			aria-keyshortcuts={shortcut}
			className={cn(
				"relative inline-flex cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full text-tone-soft transition-[color,scale] duration-150 ease-(--ease-reveal) select-none [-webkit-tap-highlight-color:transparent] before:absolute before:inset-x-0 before:-inset-y-1.5 hover:text-foreground active:scale-[0.97] in-data-[instant=true]:transition-none! motion-reduce:transition-colors motion-reduce:active:scale-none aria-pressed:text-foreground",
				className,
			)}
			{...props}
		/>
	);
}

function Icon({ theme }: { theme: Theme }) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<path d={icons[theme]} />
		</svg>
	);
}

ThemeSwitch.Option = Option;
ThemeSwitch.Icon = Icon;

export default ThemeSwitch;
