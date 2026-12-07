import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import type { Project } from "@/lib/project-api";
import { cn } from "@/lib/utils";
import type { Pace, Progress } from "./sprint-progress";
import { DEMO_SELECTION, useSprintProgress } from "./use-sprint-progress";

const STORAGE_KEY = "home.sprintProject";
const W = 300;
const H = 128;
const PAD = { left: 26, right: 8, top: 8, bottom: 20 };

const PACE_STYLE: Record<Pace, string> = {
	ahead: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
	onTrack: "bg-primary/15 text-primary",
	behind: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
};

function readSelection(): string {
	try {
		return localStorage.getItem(STORAGE_KEY) ?? "all";
	} catch {
		return "all";
	}
}

function path(points: [number, number][]): string {
	return points
		.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
		.join(" ");
}

function Chart({ progress }: { progress: Progress }) {
	const { t } = useTranslation("shared");
	const gradientId = useId();
	const { days, total, todayIndex, phase } = progress;
	const lastDay = Math.max(1, days.length - 1);
	const max = Math.max(total, 1);
	const x = (i: number) =>
		PAD.left + (i / lastDay) * (W - PAD.left - PAD.right);
	const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
	const baseline = y(0);

	const plan = days.map((d): [number, number] => [x(d.day), y(d.plan)]);
	const left = days
		.filter((d) => d.left !== null)
		.map((d): [number, number] => [x(d.day), y(d.left as number)]);
	const last = left[left.length - 1];
	const showToday = phase === "running" && last !== undefined;
	const grid = [max, Math.round(max / 2), 0];

	return (
		<svg
			viewBox={`0 0 ${W} ${H}`}
			role="img"
			aria-label={t("home.dashboard.sprint.chartLabel", {
				left: progress.left,
				total: progress.total,
			})}
			className="mt-3 h-36 w-full"
		>
			<defs>
				<linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
					<stop
						offset="0%"
						className="[stop-color:var(--primary)]"
						stopOpacity="0.28"
					/>
					<stop
						offset="100%"
						className="[stop-color:var(--primary)]"
						stopOpacity="0"
					/>
				</linearGradient>
			</defs>
			{grid.map((v) => (
				<g key={v}>
					<line
						x1={PAD.left}
						x2={W - PAD.right}
						y1={y(v)}
						y2={y(v)}
						className="stroke-border"
						strokeWidth="1"
					/>
					<text
						x={PAD.left - 5}
						y={y(v) + 3}
						textAnchor="end"
						className="fill-muted-foreground font-mono text-[8px]"
					>
						{v}
					</text>
				</g>
			))}
			<text
				x={x(0)}
				y={H - 6}
				textAnchor="start"
				className="fill-muted-foreground text-[8px]"
			>
				{t("home.dashboard.sprint.start")}
			</text>
			{showToday && todayIndex > 0 && todayIndex < lastDay ? (
				<text
					x={x(todayIndex)}
					y={H - 6}
					textAnchor="middle"
					className="fill-muted-foreground text-[8px]"
				>
					{t("home.dashboard.sprint.today")}
				</text>
			) : null}
			<text
				x={x(lastDay)}
				y={H - 6}
				textAnchor="end"
				className="fill-muted-foreground text-[8px]"
			>
				{t("home.dashboard.sprint.end")}
			</text>

			{showToday ? (
				<line
					x1={last[0]}
					x2={last[0]}
					y1={PAD.top}
					y2={baseline}
					strokeDasharray="2 3"
					className="stroke-primary/40"
					strokeWidth="1"
				/>
			) : null}
			{left.length > 1 ? (
				<path
					d={`${path(left)} L${last[0].toFixed(1)},${baseline} L${left[0][0].toFixed(1)},${baseline} Z`}
					fill={`url(#${gradientId})`}
				/>
			) : null}
			<path
				d={path(plan)}
				fill="none"
				strokeDasharray="4 3"
				strokeWidth="1.5"
				className="stroke-muted-foreground/60"
			/>
			{left.length > 1 ? (
				<path
					d={path(left)}
					fill="none"
					strokeWidth="2.25"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="stroke-primary"
				/>
			) : null}
			{showToday ? (
				<>
					<circle cx={last[0]} cy={last[1]} r="5" className="fill-primary/20" />
					<circle cx={last[0]} cy={last[1]} r="2.75" className="fill-primary" />
				</>
			) : null}
		</svg>
	);
}

/**
 * Sprint progress for one project, or all of them together. Real data: each
 * project shows its current sprint (the active one, then the next planned one
 * when it is completed). See sprint-progress.ts for how the line is worked out.
 */
export function SprintHealthCard({ projects }: { projects: Project[] }) {
	const { t } = useTranslation("shared");
	const selectId = useId();
	const [stored, setStored] = useState(readSelection);
	const selection =
		stored === "all" ||
		stored === DEMO_SELECTION ||
		projects.some((p) => p.id === stored)
			? stored
			: "all";
	const isExample = selection === DEMO_SELECTION;
	const sprint = useSprintProgress(projects, selection);
	const { progress } = sprint;

	function choose(value: string) {
		setStored(value);
		try {
			localStorage.setItem(STORAGE_KEY, value);
		} catch {
			// not persisted; the choice still applies for this visit
		}
	}

	let subtitle = "";
	if (progress) {
		const name =
			selection === "all" || sprint.sprintName === null
				? t("home.dashboard.sprint.sprintCount", { count: sprint.sprintCount })
				: sprint.sprintName;
		const when =
			progress.phase === "notStarted"
				? t("home.dashboard.sprint.startsIn", {
						count: progress.daysUntilStart,
					})
				: progress.phase === "finished"
					? t("home.dashboard.sprint.ended")
					: t("home.dashboard.sprint.daysLeft", { count: progress.daysLeft });
		subtitle = `${name} · ${when}`;
	}

	const statusText = !progress
		? ""
		: progress.phase === "notStarted"
			? t("home.dashboard.sprint.notStarted")
			: progress.phase === "finished"
				? t("home.dashboard.sprint.finished")
				: t(`home.dashboard.sprint.pace.${progress.pace}`);
	const statusStyle =
		progress && progress.phase === "running"
			? PACE_STYLE[progress.pace]
			: "bg-muted text-muted-foreground";
	const message = !progress
		? ""
		: progress.phase === "notStarted"
			? t("home.dashboard.sprint.messages.notStarted")
			: progress.phase === "finished"
				? t("home.dashboard.sprint.messages.finished")
				: t(`home.dashboard.sprint.messages.${progress.pace}`);

	return (
		<section
			aria-labelledby="sprint-title"
			className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm"
		>
			<div className="flex items-start justify-between gap-2">
				<h2
					id="sprint-title"
					className="flex items-center gap-2 pt-1 font-[Syne] text-sm font-bold"
				>
					{t("home.dashboard.sprint.title")}
					{isExample ? (
						<span className="rounded bg-muted px-1.5 py-px font-sans text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
							{t("home.dashboard.sprint.exampleBadge")}
						</span>
					) : null}
				</h2>
				<div>
					<label htmlFor={selectId} className="sr-only">
						{t("home.dashboard.sprint.projectLabel")}
					</label>
					<select
						id={selectId}
						value={selection}
						onChange={(e) => choose(e.target.value)}
						className="h-8 max-w-40 truncate rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
					>
						<option value="all">
							{t("home.dashboard.sprint.allProjects")}
						</option>
						{projects.map((p) => (
							<option key={p.id} value={p.id}>
								{p.name}
							</option>
						))}
						<option value={DEMO_SELECTION}>
							{t("home.dashboard.sprint.exampleData")}
						</option>
					</select>
				</div>
			</div>

			{sprint.isLoading ? (
				<div className="mt-3 space-y-2" aria-busy="true">
					<Skeleton className="h-4 w-2/3" />
					<Skeleton className="h-8 w-1/2" />
					<Skeleton className="h-28 w-full" />
				</div>
			) : sprint.isError ? (
				<p role="alert" className="mt-3 text-sm text-muted-foreground">
					{t("home.dashboard.sprint.error")}
				</p>
			) : !progress ? (
				<div className="mt-3">
					<p className="text-sm text-muted-foreground">
						{selection === "all"
							? t("home.dashboard.sprint.emptyAll")
							: t("home.dashboard.sprint.empty")}
					</p>
					<button
						type="button"
						onClick={() => choose(DEMO_SELECTION)}
						className="mt-2 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
					>
						{t("home.dashboard.sprint.seeExample")}
					</button>
				</div>
			) : progress.total === 0 ? (
				<>
					<p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
					<p className="mt-3 text-sm text-muted-foreground">
						{t("home.dashboard.sprint.noTickets")}
					</p>
				</>
			) : (
				<>
					<p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>

					<div className="mt-3 flex items-end justify-between gap-3">
						<p className="flex items-baseline gap-1.5">
							<span className="font-mono text-3xl font-semibold leading-none tabular-nums">
								{progress.left}
							</span>
							<span className="text-xs text-muted-foreground">
								{t(`home.dashboard.sprint.left_${progress.unit}`, {
									total: progress.total,
								})}
							</span>
						</p>
						<span
							className={cn(
								"shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
								statusStyle,
							)}
						>
							{statusText}
						</span>
					</div>

					<div
						className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
						role="progressbar"
						aria-valuenow={progress.percentDone}
						aria-valuemin={0}
						aria-valuemax={100}
						aria-label={t("home.dashboard.sprint.done", {
							percent: progress.percentDone,
						})}
					>
						<div
							className="h-full rounded-full bg-linear-to-r from-primary to-primary/60"
							style={{ width: `${progress.percentDone}%` }}
						/>
					</div>
					<p className="mt-1 text-[11px] text-muted-foreground">
						{t("home.dashboard.sprint.done", { percent: progress.percentDone })}
					</p>

					<Chart progress={progress} />

					<div className="mt-1 flex items-center gap-4 text-[11px] text-muted-foreground">
						<span className="inline-flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="h-0.5 w-3.5 rounded bg-primary"
							/>
							{t("home.dashboard.sprint.workLeft")}
						</span>
						<span className="inline-flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="h-0 w-3.5 border-t border-dashed border-muted-foreground"
							/>
							{t("home.dashboard.sprint.plan")}
						</span>
					</div>

					<p className="mt-2.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs leading-snug text-foreground/80">
						{message}
					</p>
					<p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
						{isExample
							? t("home.dashboard.sprint.exampleNote")
							: t("home.dashboard.sprint.howToRead")}
					</p>
				</>
			)}
		</section>
	);
}
