import {
	Bot,
	ClipboardList,
	Play,
	RefreshCw,
	SearchCheck,
	User,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { STAGES, type Stage } from "./dashboard/types";

// Static class strings so Tailwind can see them.
const LANES: Record<
	Stage,
	{ icon: typeof Play; bar: string; chip: string; tint: string; count: number }
> = {
	plan: {
		icon: ClipboardList,
		bar: "bg-sky-500",
		chip: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
		tint: "bg-sky-500/[0.05]",
		count: 4,
	},
	act: {
		icon: Play,
		bar: "bg-amber-500",
		chip: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
		tint: "bg-amber-500/[0.05]",
		count: 3,
	},
	check: {
		icon: SearchCheck,
		bar: "bg-violet-500",
		chip: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
		tint: "bg-violet-500/[0.05]",
		count: 2,
	},
	adapt: {
		icon: RefreshCw,
		bar: "bg-emerald-500",
		chip: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
		tint: "bg-emerald-500/[0.05]",
		count: 5,
	},
};

// Decorative tickets; each starts in a different lane (negative delay).
const CARDS = [
	{ key: "PAC-12", row: 0, delay: "0s", agent: true, priority: "bg-red-500" },
	{
		key: "PAC-7",
		row: 1,
		delay: "-4s",
		agent: false,
		priority: "bg-amber-500",
	},
	{ key: "PAC-3", row: 2, delay: "-8s", agent: true, priority: "bg-sky-500" },
] as const;

const ROW_START_REM = 3.1;
const ROW_STEP_REM = 4.1;

/**
 * Animated four-lane board for the empty workspace. Tickets drift through
 * Plan → Act → Check → Adapt on a gently tilted plane that levels on hover.
 * Each ticket's wrapper is exactly one lane wide, so every step lands in the
 * next lane (see .showcase-card in index.css).
 */
export function BoardShowcase() {
	const { t } = useTranslation("shared");
	return (
		<figure className="m-0">
			<div className="showcase-tilt rounded-2xl border border-border/60 bg-card p-3.5 shadow-xl shadow-primary/10">
				<div className="mb-3 flex items-center justify-between gap-2 px-0.5">
					<p className="font-[Syne] text-sm font-bold">
						{t("home.boardPreview.title")}
					</p>
					<div className="flex items-center gap-3 text-[11px] text-muted-foreground">
						<span className="inline-flex items-center gap-1">
							<User className="size-3" aria-hidden="true" />
							{t("home.boardPreview.person")}
						</span>
						<span className="inline-flex items-center gap-1">
							<Bot className="size-3 text-primary" aria-hidden="true" />
							{t("home.boardPreview.agent")}
						</span>
					</div>
				</div>

				<div
					role="img"
					aria-label={t("home.boardPreview.label")}
					className="relative"
				>
					<div className="grid grid-cols-4 gap-2">
						{STAGES.map((stage) => {
							const lane = LANES[stage];
							const Icon = lane.icon;
							return (
								<div
									key={stage}
									className={`relative h-[16.5rem] overflow-hidden rounded-xl border border-border/50 p-1.5 ${lane.tint}`}
								>
									<div
										aria-hidden="true"
										className={`absolute inset-x-0 top-0 h-1 ${lane.bar}`}
									/>
									<div className="mt-1 flex items-center gap-1 px-0.5">
										<span
											className={`flex size-5 items-center justify-center rounded-md ${lane.chip}`}
										>
											<Icon className="size-3" aria-hidden="true" />
										</span>
										<p className="truncate text-[10px] font-bold uppercase tracking-wide">
											{t(`home.dashboard.stages.${stage}.name`)}
										</p>
										<span className="ml-auto rounded-full bg-background/80 px-1.5 font-mono text-[9px] tabular-nums text-muted-foreground">
											{lane.count}
										</span>
									</div>
								</div>
							);
						})}
					</div>

					{CARDS.map((card) => (
						<div
							key={card.key}
							aria-hidden="true"
							className="showcase-card absolute left-0 w-[calc((100%-1.5rem)/4)]"
							style={{
								top: `${ROW_START_REM + card.row * ROW_STEP_REM}rem`,
								animationDelay: card.delay,
							}}
						>
							<div className="mx-1.5 rounded-lg border border-border/70 bg-background p-2 shadow-md shadow-black/10">
								<div className="flex items-center gap-1">
									<span className={`size-1.5 rounded-full ${card.priority}`} />
									<span className="font-mono text-[9px] font-semibold text-muted-foreground">
										{card.key}
									</span>
									<span className="ml-auto flex size-4 items-center justify-center rounded-full bg-primary/15 text-primary">
										{card.agent ? (
											<Bot className="size-2.5" />
										) : (
											<User className="size-2.5" />
										)}
									</span>
								</div>
								<div className="mt-1.5 h-1.5 w-11/12 rounded bg-foreground/15" />
								<div className="mt-1 h-1.5 w-2/3 rounded bg-foreground/10" />
								<div className="mt-2 h-3 w-9 rounded-full bg-primary/15" />
							</div>
						</div>
					))}
				</div>
			</div>
			<figcaption className="mt-3 px-1 text-xs text-muted-foreground">
				{t("home.boardPreview.caption")}
			</figcaption>
		</figure>
	);
}
