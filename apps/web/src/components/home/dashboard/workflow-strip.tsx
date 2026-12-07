import {
	ChevronRight,
	ClipboardList,
	Play,
	RefreshCw,
	SearchCheck,
} from "lucide-react";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { Stage, StageStat } from "./types";

const ICONS = {
	plan: ClipboardList,
	act: Play,
	check: SearchCheck,
	adapt: RefreshCw,
} as const;

export function WorkflowStrip({
	stats,
	active,
	loading,
	onToggle,
}: {
	stats: StageStat[];
	active: Stage | null;
	loading: boolean;
	onToggle: (stage: Stage) => void;
}) {
	const { t } = useTranslation("shared");
	return (
		<div className="space-y-2">
			<section
				aria-label={t("home.dashboard.strip.label")}
				className="grid grid-cols-2 gap-3 lg:flex lg:items-stretch"
			>
				{stats.map((s, i) => {
					const selected = active === s.stage;
					const name = t(`home.dashboard.stages.${s.stage}.name`);
					const Icon = ICONS[s.stage];
					return (
						<Fragment key={s.stage}>
							<button
								type="button"
								aria-pressed={selected}
								aria-label={t("home.dashboard.strip.filterBy", { stage: name })}
								onClick={() => onToggle(s.stage)}
								className={cn(
									"group relative flex-1 overflow-hidden rounded-2xl border bg-card p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
									selected
										? "border-primary bg-primary/5 shadow-lg shadow-primary/10"
										: "border-border/60 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md",
								)}
							>
								<div
									aria-hidden="true"
									className={cn(
										"absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-primary to-transparent transition-opacity",
										selected
											? "opacity-100"
											: "opacity-0 group-hover:opacity-60",
									)}
								/>
								<div className="flex items-center justify-between gap-2">
									<span
										className={cn(
											"flex size-8 items-center justify-center rounded-lg transition-colors",
											selected
												? "bg-primary text-primary-foreground"
												: "bg-primary/10 text-primary",
										)}
									>
										<Icon className="size-4" aria-hidden="true" />
									</span>
									<span className="font-mono text-3xl font-semibold leading-none tabular-nums">
										{loading || s.pending || s.unavailable ? "–" : s.count}
									</span>
								</div>
								<p className="mt-3 font-[Syne] text-sm font-bold">{name}</p>
								<p className="truncate text-xs text-muted-foreground">
									{s.unavailable
										? t("home.dashboard.strip.unavailable")
										: t(`home.dashboard.stages.${s.stage}.hint`)}
								</p>
								<div
									className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
									role="progressbar"
									aria-valuenow={s.percent}
									aria-valuemin={0}
									aria-valuemax={100}
									aria-label={name}
								>
									<div
										className="h-full rounded-full bg-linear-to-r from-primary to-primary/60 transition-[width] duration-500"
										style={{ width: `${s.percent}%` }}
									/>
								</div>
							</button>
							{i < stats.length - 1 ? (
								<ChevronRight
									aria-hidden="true"
									className="hidden size-5 shrink-0 self-center text-muted-foreground/50 lg:block"
								/>
							) : null}
						</Fragment>
					);
				})}
			</section>
			<p className="text-xs text-muted-foreground">
				{t("home.dashboard.strip.note")}
			</p>
		</div>
	);
}
