import { useState, useSyncExternalStore } from "react";
import { Drawer } from "vaul";

import { icons } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { siteConfig } from "#config/site";

type Props = { menu: "nav" | "footer"; currentPath?: string };

const desktopQuery = "(min-width: 640px)";

const subscribeDesktop = (onChange: () => void) => {
	const media = window.matchMedia(desktopQuery);
	media.addEventListener("change", onChange);
	return () => media.removeEventListener("change", onChange);
};

const getDesktop = () => window.matchMedia(desktopQuery).matches;

const subscribeTheme = (onChange: () => void) => {
	const observer = new MutationObserver(onChange);
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["data-theme-preference"],
	});
	return () => observer.disconnect();
};

const subscribePage = (onChange: () => void) => {
	document.addEventListener("astro:after-swap", onChange);
	return () => document.removeEventListener("astro:after-swap", onChange);
};

const getPage = () => location.pathname;

const getTheme = () =>
	document.documentElement.dataset.themePreference ?? "auto";

export default function MobileDrawer({ menu, currentPath = "/" }: Props) {
	const page = useSyncExternalStore(subscribePage, getPage, () => currentPath);
	const [openPage, setOpenPage] = useState<string>();
	const open = openPage === page;
	const setOpen = (next: boolean) => setOpenPage(next ? page : undefined);
	const [instant, setInstant] = useState(false);
	const desktop = useSyncExternalStore(
		subscribeDesktop,
		getDesktop,
		() => false,
	);
	const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "auto");
	const isNav = menu === "nav";

	if (open && desktop) setOpen(false);

	return (
		<Drawer.Root
			open={open}
			onOpenChange={setOpen}
			autoFocus
			shouldScaleBackground={false}
		>
			<Drawer.Trigger
				aria-label={isNav ? "Open navigation" : "Open footer menu"}
				onClick={(event) => setInstant(event.detail === 0)}
				className="group -mr-3 inline-flex size-11 cursor-pointer items-center justify-center text-tone-mid transition-[color,scale] duration-150 ease-(--ease-reveal) [-webkit-tap-highlight-color:transparent] hover:text-foreground active:scale-[0.97] motion-reduce:transition-colors sm:hidden"
			>
				{isNav ? (
					<span
						aria-hidden="true"
						className={cn(
							"flex w-5 flex-col gap-[6px] *:h-px *:w-full *:bg-current",
							instant
								? "*:transition-none"
								: "*:transition-[translate,rotate,opacity] *:duration-200 *:ease-(--ease-reveal) motion-reduce:*:transition-none",
						)}
					>
						<span className="group-data-[state=open]:translate-y-[7px] group-data-[state=open]:rotate-45" />
						<span className="group-data-[state=open]:opacity-0" />
						<span className="group-data-[state=open]:-translate-y-[7px] group-data-[state=open]:-rotate-45" />
					</span>
				) : (
					<span aria-hidden="true" className="tracking-[-0.2em]">
						···
					</span>
				)}
			</Drawer.Trigger>
			<Drawer.Portal>
				<Drawer.Overlay
					data-mobile-drawer=""
					data-instant={instant}
					className="fixed inset-0 z-40 bg-black/40"
				/>
				<Drawer.Content
					data-mobile-drawer=""
					data-instant={instant}
					aria-describedby={undefined}
					onKeyDownCapture={() => setInstant(true)}
					onPointerDownCapture={() => setInstant(false)}
					className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-xl border-t border-border bg-background text-foreground outline-none"
				>
					<div className="mx-auto min-h-0 w-full max-w-[42rem] overflow-y-auto overscroll-contain px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
						<div
							aria-hidden="true"
							className="mx-auto mb-3 h-1 w-8 rounded-full bg-border"
						/>
						<div className="mb-3 flex items-center justify-between gap-4">
							<Drawer.Title className="text-sm text-tone-soft">
								{isNav ? "navigation" : "settings"}
							</Drawer.Title>
							<Drawer.Close
								aria-label="Close drawer"
								className="-mr-2 inline-flex min-h-11 cursor-pointer items-center px-2 text-sm text-tone-soft"
							>
								close
							</Drawer.Close>
						</div>
						{isNav ? (
							<nav aria-label="Mobile primary">
								<ul className="flex flex-col text-base">
									{siteConfig.shortcuts.nav.map((item) => {
										const active =
											item.href === "/"
												? currentPath === "/"
												: currentPath === item.href ||
													currentPath.startsWith(`${item.href}/`);
										return (
											<li key={item.href} data-tui-row="">
												<a
													href={item.href}
													aria-current={active ? "page" : undefined}
													aria-keyshortcuts={item.shortcut}
													onClick={() => setOpen(false)}
													className={cn(
														"flex min-h-12 items-center justify-between gap-4 no-underline",
														active
															? "text-foreground font-[575]"
															: "text-tone-mid",
													)}
												>
													<span className="lowercase">{item.title}</span>
													<span className="kbd" aria-hidden="true">
														{item.shortcut}
													</span>
												</a>
											</li>
										);
									})}
								</ul>
							</nav>
						) : (
							<div className="flex flex-col gap-4 text-base">
								<a
									href={`${siteConfig.links.github}/glpecile.xyz`}
									target="_blank"
									rel="noopener noreferrer"
									onClick={() => setOpen(false)}
									className="action flex min-h-11"
								>
									<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
										<path d={icons.code} />
									</svg>
									source code
								</a>
								<fieldset className="flex flex-col">
									<legend className="mb-2 text-sm text-tone-soft">theme</legend>
									{siteConfig.shortcuts.theme.map((item) => (
										<button
											key={item.theme}
											type="button"
											aria-pressed={theme === item.theme}
											aria-keyshortcuts={item.shortcut}
											onClick={() =>
												document
													.querySelector<HTMLButtonElement>(
														`footer [data-theme-option="${item.theme}"]`,
													)
													?.click()
											}
											className={cn(
												"flex min-h-12 cursor-pointer items-center justify-between gap-4 text-left transition-colors duration-150 in-data-[instant=true]:transition-none",
												theme === item.theme
													? "text-foreground"
													: "text-tone-mid",
											)}
										>
											<span className="inline-flex items-center gap-2.5">
												{item.theme}
												<span
													aria-hidden="true"
													className={cn(
														"size-1.5 rounded-full bg-link transition-[opacity,scale] duration-200 ease-(--ease-reveal) in-data-[instant=true]:transition-none! motion-reduce:transition-opacity",
														theme === item.theme
															? "opacity-100"
															: "scale-50 opacity-0",
													)}
												/>
											</span>
											<span className="kbd" aria-hidden="true">
												{item.shortcut}
											</span>
										</button>
									))}
								</fieldset>
							</div>
						)}
					</div>
				</Drawer.Content>
			</Drawer.Portal>
		</Drawer.Root>
	);
}
