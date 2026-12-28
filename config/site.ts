export type SiteConfig = typeof siteConfig;

export type ContactInfo = {
	email: string;
	location: string;
	phone?: string;
	linkedin?: string;
};

export type WorkExperience = {
	role: string;
	company: string;
	period: string;
	place: string;
	url?: string;
	summary?: string;
	highlights?: readonly string[];
};

export type EducationItem = {
	school: string;
	credential: string;
	period: string;
	location?: string;
	url?: string;
	details?: readonly string[];
};

export type ProjectEntry = {
	name: string;
	stack: string;
	period?: string;
	url?: string;
	/** Spans the full row of the bento grid on /work. */
	wide?: boolean;
	highlights: readonly string[];
};

export type SkillGroup = {
	category: string;
	items: readonly string[];
};

export type LanguageItem = {
	language: string;
	level: string;
};

export type CertificateItem = {
	title: string;
	issuer: string;
	issued: string;
	url?: string;
	details?: readonly string[];
};

export type CvFile = {
	href: string;
	fileName: string;
	label: string;
	heading: string;
};

export type ArcadeGame = {
	/** Folder in public/arcade/play and suffix of the art in src/assets/arcade. */
	slug: string;
	title: string;
	pitch: string;
	made: string;
	engine: string;
	language: string;
	controls: string;
	/** Runs only in 16:9, so a tall screen shows it as a wide strip. */
	wide?: true;
	/** Needs keys: touch screens get the control panel. */
	pad?: true;
};

type NavItem = {
	title: string;
	href: string;
	shortcut: string;
};

type ThemeItem = {
	theme: "auto" | "light" | "dark";
	shortcut: string;
};

const nav = [
	{
		title: "Home",
		href: "/",
		shortcut: "h",
	},
	{
		title: "Blog",
		href: "/blog",
		shortcut: "b",
	},
	{
		title: "Work",
		href: "/work",
		shortcut: "w",
	},
	{
		title: "Arcade",
		href: "/arcade",
		shortcut: "g",
	},
] satisfies NavItem[];

const theme = [
	{
		theme: "auto",
		shortcut: "a",
	},
	{
		theme: "light",
		shortcut: "l",
	},
	{
		theme: "dark",
		shortcut: "d",
	},
] satisfies ThemeItem[];

export const siteConfig = {
	author: "Gian Luca Pecile",
	name: "glpecile's personal site",
	shortName: "glpecile",
	description:
		"Frontend engineer focused on design systems and high-craft product UI.",
	keywords: [
		"gian luca pecile",
		"glpecile",
		"frontend engineer",
		"software engineer",
		"design systems",
		"react",
		"react native",
		"typescript",
		"astro",
		"product ui",
		"web3",
		"buenos aires",
	],
	emoji: "🧙",
	backgroundColor: "#f6f7f9",
	themeColor: "#f6f7f9",
	siteUrl: "https://glpecile.xyz",
	category: "personal site",
	shortcuts: {
		nav,
		theme,
		blog: {
			latestPostCount: 9,
		},
	},
	links: {
		x: "https://x.com/glpwzrd",
		bluesky: "https://bsky.app/profile/glpecile.xyz",
		github: "https://github.com/glpecile",
		letterboxd: "https://letterboxd.com/Glp/",
	},
	contact: {
		email: "hello@glpecile.xyz",
		location: "Buenos Aires, Argentina",
	} satisfies ContactInfo,
	work: [
		{
			role: "Senior Frontend Engineer",
			company: "Humand",
			period: "Sep 2026 - Present",
			place: "Buenos Aires · Hybrid",
			url: "https://humand.co",
			highlights: [
				"Build and maintain user-facing features for Humand's web applications, translating design wireframes into responsive, high-quality interfaces across devices and screen sizes.",
				"Optimize applications for speed and scalability, and troubleshoot complex issues to improve performance and user experience.",
				"Integrate APIs and third-party services, review code to keep quality consistent across projects, and contribute to technical documentation.",
				"Help plan project timelines and deliverables, bringing current industry practices into the team's development process.",
			],
		},
		{
			role: "Freelance Software Engineer",
			company: "Roubaix",
			period: "Sep 2026 - Oct 2026",
			place: "Buenos Aires · Remote",
			url: "https://roubaix.com.ar",
			highlights: [
				"Designed and built roubaix.com.ar, the catalogue site for a professional hair-colour brand: products, four tone charts with the printed hair locks, and a downloadable PDF catalogue.",
				"Built an admin tool to edit products, tones, and images on Cloudflare D1 and R2, with an audit history that highlights each change.",
				"Shipped it with Next.js 16 and Effect on Cloudflare Workers, with shared-element photo transitions and Cmd+K catalogue search.",
			],
		},
		{
			role: "Software / Frontend Engineer",
			company: "POAP - Proof Of Attendance Protocol",
			period: "Jan 2025 - Aug 2026",
			place: "Buenos Aires · Hybrid",
			url: "https://poap.xyz",
			highlights: [
				"Build and own reusable React/TypeScript components and shared UI patterns for POAP — the web3 protocol for issuing digital collectibles (NFTs) — keeping the interface consistent and high-quality at scale.",
				"Ship features for POAP Home, POAP's React Native mobile app, across iOS and Android — sharing TypeScript patterns and design language with the web surfaces.",
				"Prototyped an unreleased location-based game in Expo / React Native with real-world Mapbox maps integration, and distilled the map-engineering patterns into a [blog post](https://glpecile.xyz/blog/on-working-with-maps).",
				"Ship polished, high-traffic collectible (NFT) interfaces end to end — from UI implementation through code review and release — improving reliability, performance, and product feel.",
			],
		},
		{
			role: "Teaching Assistant",
			company: "ITBA - Instituto Tecnologico de Buenos Aires",
			period: "Mar 2024 - Jul 2025",
			place: "Buenos Aires · Remote",
			url: "https://www.itba.edu.ar",
			highlights: [
				"Led technical sessions and code reviews on multiplatform mobile development, instilling production-grade engineering best practices.",
				"Mentored students through architecting and shipping apps across iOS and Android.",
			],
		},
		{
			role: "Software Engineer",
			company: "Aligned",
			period: "Dec 2023 - Sep 2024",
			place: "Buenos Aires · Hybrid",
			url: "https://explorer.alignedlayer.com",
			highlights: [
				"Designed and built the user-facing block explorer for zero-knowledge proofs in the Aligned verification layer — turning dense, real-time on-chain proof and batch data into a clear, legible interface.",
				"Owned the explorer frontend from concept to production, working mostly in Elixir (Phoenix) against protocol APIs.",
				"Built initial versions of Aligned's Next.js landing sites and an unreleased token bridge from Starknet to Ethereum and zkSync.",
			],
		},
		{
			role: "Frontend Engineer",
			company: "Constellation Network",
			period: "Aug 2022 - Mar 2023",
			place: "Remote",
			url: "https://constellationnetwork.io",
			highlights: [
				"Designed and built Courtyard, an anonymous chat app authenticated with the Constellation web wallet — wallet-based sign-in was novel at the time — owning the product UI end to end.",
				"Built the app with Next.js, TypeScript, and Zustand, shipping complex chat features such as a draggable picture-in-picture view and a queue system.",
			],
		},
		{
			role: "Social Media Designer",
			company: "ITBA Computer Society",
			period: "Nov 2019 - Dec 2021",
			place: "Buenos Aires",
			url: "https://csitba.web.app/",
			highlights: [
				"Produced brand and design assets for a student technology community.",
			],
		},
	] satisfies WorkExperience[],
	education: [
		{
			school: "Instituto Tecnologico de Buenos Aires",
			credential: "Software Engineering, Computer Software Engineering",
			period: "Mar 2017 - Feb 2025",
			location: "Buenos Aires, Argentina",
			url: "https://www.itba.edu.ar",
			details: [
				"Thesis: privacy-preserving image classification with fully homomorphic encryption (CNN + Concrete ML / Zama).",
			],
		},
		{
			school: "Southern International School",
			credential: "High School Diploma",
			period: "2011 - 2016",
			location: "Buenos Aires, Argentina",
			url: "https://intschools.org/en/southern",
		},
	] satisfies EducationItem[],
	projects: [
		{
			name: "glpecile.xyz — Personal site & design system",
			stack: "Astro / TypeScript / Tailwind CSS",
			url: "https://glpecile.xyz",
			wide: true,
			highlights: [
				"Designed and built this site as a hand-crafted component system — consistent type, color, and motion tokens driving every page from a single config.",
				"Engineered a custom CV generator that renders a typeset PDF programmatically (pdf-lib) from the same content source as the live site.",
				"Sweated the details: reveal/stagger animations, keyboard shortcuts, dark/light theming, and an /llms.txt export for agents.",
			],
		},
		{
			name: "hachikuji",
			stack: "Rust / zsh / Nushell",
			url: "https://github.com/glpecile/hachikuji",
			highlights: [
				"Built and shipped an IDE-style completion popup for zsh with no pty wrapper — ZLE draws it, so zsh stays the foreground process.",
				"About 2 MB per shell (inshellisense: ~43 MB) — one Rust helper per shell over a shared mmap index of 1,455 Fig specs.",
				"Published to Homebrew through my own tap (brew install glpecile/tap/hachikuji) — prebuilt macOS binaries with pinned SHA-256s, so installing needs no Rust toolchain.",
			],
		},
		{
			name: "shinobu",
			stack: "React Native / Expo / TypeScript",
			url: "https://github.com/glpecile/shinobu",
			highlights: [
				"Building a DB-less, cross-platform media tracker (iOS / Android / web) — log a movie, episode, or manga chapter once and it fans out to every connected tracking service (Trakt, AniList, Letterboxd), with the same providers aggregated back into one feed.",
				"Modern Expo stack — expo-router, React 19 with the React Compiler, TanStack Query, Effect, Reanimated, and Tailwind-based styling — from a single TypeScript codebase.",
			],
		},
		{
			name: "norph",
			stack: "React Native / Reanimated / TypeScript",
			url: "https://github.com/glpecile/norph",
			highlights: [
				"Published @glpecile/norph, a Reanimated port of torph: text that morphs into its next value on iOS, Android, and web from one implementation.",
				"Shared words and characters slide to their new places, and numbers roll digit by digit, aligned on the decimal point.",
			],
		},
		{
			name: "apocrypha",
			stack: "Void / React / Cloudflare Workers",
			url: "https://apocrypha.glpecile.xyz",
			highlights: [
				"Built and shipped a site of film essays written by machines, prompted by a human — MDX essays with TMDB film data. Full-stack on Void (Vite for Cloudflare Workers): prerendered pages with no React until search opens, a D1 view counter, and satori OG images.",
			],
		},
		{
			name: "ITBA Coursework",
			stack: "Python / PyTorch / C / Java / PostgreSQL / Redis",
			url: "https://github.com/glpecile",
			wide: true,
			highlights: [
				"Thesis: a PyTorch CNN that detects people in images, compiled with Concrete ML to run inference on FHE-encrypted data, with a web demo.",
				"Perceptrons, search and optimization algorithms written from scratch in Python.",
				"Cryptography & steganography tooling, a multithreaded socket server in C, distributed object computing in Java, and a Postgres/Redis-backed data platform.",
			],
		},
	] satisfies ProjectEntry[],
	arcade: [
		{
			slug: "piopio",
			title: "Piopio vs. las citas",
			pitch:
				"Seven dates this week. Piopio would rather stay home. Shoot the word NO, or sit down and wait to win.",
			made: "Dec 2026",
			engine: "Phaser",
			language: "Spanish",
			controls: "keyboard, gamepad or touch",
		},
		{
			slug: "reconocer",
			title: "Reconocer",
			pitch:
				"Two stalled trains, window to window. Talk through the fogged glass. Time runs backwards for one of you.",
			made: "Dec 2026",
			engine: "Godot",
			language: "Spanish",
			controls: "mouse or touch",
		},
		{
			slug: "toast",
			title: "Toast to the Past",
			pitch:
				"Send toast 20 minutes into the past. Crash into strangers and reach Jon Hamm before Friday at nine.",
			made: "Dec 2026",
			engine: "Godot",
			language: "English",
			controls: "mouse, keyboard or touch",
			wide: true,
		},
		{
			slug: "seis",
			title: "6°",
			pitch:
				"Six games in a book, 1952 to 2021. Kevin Bacon waits in the basement under the last page.",
			made: "Nov 2026",
			engine: "Godot",
			language: "Spanish",
			controls: "keyboard and mouse, or touch",
			wide: true,
			pad: true,
		},
		{
			slug: "escalera",
			title: "Escalera",
			pitch:
				"Rock, paper, scissors on a staircase that remembers your life better than you do.",
			made: "Oct 2026",
			engine: "three.js",
			language: "Spanish",
			controls: "mouse, keyboard or touch",
		},
	] satisfies ArcadeGame[],
	// Only include pull requests merged upstream.
	contributions: [
		{
			name: "Nitro UI",
			repo: "margelo/nitro-ui",
			pr: 1621,
			summary:
				"Fixed an Android crash when rotating the screen or switching themes.",
		},
		{
			name: "React Native Bottom Sheet",
			repo: "software-mansion/react-native-bottom-sheet",
			pr: 141,
			summary:
				"Added a rubber-band effect when dragging a sheet past its highest snap point.",
			article: "/blog/shinobu",
		},
		{
			name: "react-map-gl",
			repo: "visgl/react-map-gl",
			pr: 2521,
			summary:
				"Restored the missing Mapbox search styles in the geocoder example.",
		},
	].map(({ repo, pr, ...entry }) => ({
		...entry,
		pr,
		url: `https://github.com/${repo}/pull/${pr}`,
	})),
	skills: [
		{
			category: "Frontend & UI",
			items: [
				"React Native / Expo",
				"React",
				"TypeScript",
				"Next.js",
				"CSS",
				"Tailwind CSS",
				"Astro",
				"Responsive & accessible UI",
			],
		},
		{
			category: "Design Systems & Craft",
			items: [
				"Reusable component libraries",
				"Design tokens & consistency at scale",
				"Animation, motion & interaction design",
				"Information-dense UI",
			],
		},
		{
			category: "Languages",
			items: [
				"TypeScript",
				"JavaScript",
				"Python",
				"Rust",
				"Elixir",
				"Java",
				"C",
				"SQL",
			],
		},
		{
			category: "Backend & Data",
			items: [
				"Phoenix (Elixir)",
				"Effect (TypeScript)",
				"Data pipelines & indexing",
				"PostgreSQL",
				"REST APIs",
			],
		},
		{
			category: "AI / ML",
			items: [
				"AI-assisted development (Claude Code, agent-ready /llms.txt)",
				"Machine learning (PyTorch)",
				"Privacy-preserving ML (FHE, Concrete ML)",
				"LLM application patterns",
			],
		},
		{
			category: "Cloud & Tooling",
			items: ["AWS", "Cloudflare Workers", "Vercel", "Git", "CI/CD"],
		},
	] satisfies SkillGroup[],
	languages: [
		{ language: "Spanish", level: "Native" },
		{ language: "English", level: "Native (IB Higher Level)" },
		{ language: "Italian", level: "C1 (CILS certified)" },
		{ language: "Portuguese", level: "Conversational (IB Standard Level)" },
	] satisfies LanguageItem[],
	certificates: [
		{
			title: "Animations on the Web Course",
			issuer: "Emil Kowalski",
			issued: "Aug 2024",
			details: [
				"Certificate: Animations on the Web Course Certificate taught by Emil Kowalski",
			],
			url: "https://animations.dev/",
		},
		{
			title:
				"Certificazione di Lingua Italiana come Lingua Straniera, livello C1 (CILS)",
			issuer: "Universita per Stranieri di Siena",
			issued: "Dec 2016",
			url: "https://cils.unistrasi.it/",
		},
		{
			title:
				"International Baccalaureate (IB) Certificate (Economics, English, Italian, Portuguese, Spanish)",
			issuer: "International Baccalaureate",
			issued: "Nov 2016",
			url: "https://www.ibo.org/",
		},
		{
			title: "International General Certificate of Secondary School (IGCSE)",
			issuer: "University of Cambridge",
			issued: "Nov 2014",
			url: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-upper-secondary/cambridge-igcse/",
		},
	] satisfies CertificateItem[],
	cv: {
		href: "/work/cv.pdf",
		fileName: "gian-luca-pecile-cv.pdf",
		label: "download cv",
		heading:
			"Frontend engineer building design systems and high-craft product interfaces.",
	} satisfies CvFile,
} as const;
