import { useTranslation } from "react-i18next";
import { SAMPLE_SPRINT, sampleBurndown } from "./mock-data";

const W = 240;
const H = 90;
const PAD = 6;

function path(points: [number, number][]): string {
	return points
		.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
		.join(" ");
}

/** Burndown. SAMPLE data until the sprint burndown endpoint exists. */
export function SprintHealthCard() {
	const { t } = useTranslation("shared");
	const data = sampleBurndown();
	const max = SAMPLE_SPRINT.pointsTotal;
	const x = (day: number) =>
		PAD + (day / SAMPLE_SPRINT.daysTotal) * (W - PAD * 2);
	const y = (v: number) => PAD + (1 - v / max) * (H - PAD * 2);
	const ideal = data.map((p): [number, number] => [x(p.day), y(p.ideal)]);
	const actual = data
		.filter((p) => p.actual !== null)
		.map((p): [number, number] => [x(p.day), y(p.actual as number)]);
	const last = data.filter((p) => p.actual !== null).at(-1);
	const behind = last ? (last.actual as number) > last.ideal : false;

	return (
		<section
			aria-labelledby="sprint-title"
			className="rounded-2xl border border-border/60 bg-card shadow-sm p-4"
		>
			<div className="flex items-center justify-between gap-2">
				<h2 id="sprint-title" className="font-[Syne] text-sm font-bold">
					{t("home.dashboard.sprint.title")}
				</h2>
				<span className="rounded bg-muted px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
					{t("home.dashboard.sprint.sample")}
				</span>
			</div>
			<p className="mt-0.5 text-xs text-muted-foreground">
				{SAMPLE_SPRINT.name} ·{" "}
				{t("home.dashboard.sprint.daysLeft", {
					count: SAMPLE_SPRINT.daysTotal - SAMPLE_SPRINT.daysElapsed,
				})}
			</p>
			<svg
				viewBox={`0 0 ${W} ${H}`}
				role="img"
				aria-label={t("home.dashboard.sprint.aria", {
					remaining: last?.actual ?? 0,
					total: max,
				})}
				className="mt-3 h-24 w-full"
			>
				<path
					d={path(ideal)}
					fill="none"
					strokeDasharray="3 3"
					className="stroke-muted-foreground/50"
					strokeWidth="1.5"
				/>
				<path
					d={path(actual)}
					fill="none"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="stroke-primary"
				/>
			</svg>
			<div className="mt-1 flex items-center justify-between text-xs">
				<span className="flex items-center gap-3 text-muted-foreground">
					<span className="inline-flex items-center gap-1">
						<span aria-hidden="true" className="h-0.5 w-3 bg-primary" />
						{t("home.dashboard.sprint.actual")}
					</span>
					<span className="inline-flex items-center gap-1">
						<span
							aria-hidden="true"
							className="h-0.5 w-3 border-t border-dashed border-muted-foreground"
						/>
						{t("home.dashboard.sprint.ideal")}
					</span>
				</span>
				<span
					className={
						behind
							? "font-medium text-amber-600 dark:text-amber-400"
							: "font-medium text-primary"
					}
				>
					{behind
						? t("home.dashboard.sprint.behind")
						: t("home.dashboard.sprint.onTrack")}
				</span>
			</div>
		</section>
	);
}
