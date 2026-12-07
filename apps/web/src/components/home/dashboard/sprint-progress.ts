import type { Sprint } from "@/lib/interaction-api";

const DAY_MS = 24 * 60 * 60 * 1000;

/** One ticket in a sprint: its size and when it was finished, if it is. */
export interface SprintTask {
	points: number;
	/** ISO time the ticket was last updated while in a Done status. */
	doneAt: string | null;
}

export interface SprintData {
	id: string;
	projectId: string;
	name: string;
	/** UTC midnight of the first / last day. */
	start: number;
	end: number;
	tasks: SprintTask[];
}

export interface DayPoint {
	day: number;
	/** Work left if the sprint went exactly to plan. */
	plan: number;
	/** Work actually left; null for days that have not happened yet. */
	left: number | null;
}

export type Phase = "notStarted" | "running" | "finished";
export type Pace = "ahead" | "onTrack" | "behind";

export interface Progress {
	/** Story points, or tickets when no ticket has points. */
	unit: "points" | "tickets";
	total: number;
	left: number;
	percentDone: number;
	days: DayPoint[];
	todayIndex: number;
	daysLeft: number;
	daysUntilStart: number;
	phase: Phase;
	pace: Pace;
}

/** Within this share of the total counts as "on track". */
const ON_TRACK_SHARE = 0.1;

/** "YYYY-MM-DD…" → UTC midnight, or null when it is not a date. */
export function toDay(iso: string | null | undefined): number | null {
	if (!iso) return null;
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
	if (!m) return null;
	return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** The viewer's local calendar day as UTC midnight. */
export function todayDay(now: Date = new Date()): number {
	return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

function dated(sprints: Sprint[]) {
	return sprints.flatMap((s) => {
		const start = toDay(s.start_date);
		const end = toDay(s.end_date);
		return start !== null && end !== null && end >= start
			? [{ sprint: s, start, end }]
			: [];
	});
}

/**
 * The sprint to show for one project: the active one; once it is completed,
 * the next planned one that has not already ended; and with none of those,
 * the most recently finished one. Sprints without dates cannot be charted.
 */
export function pickSprint(
	sprints: Sprint[],
	today: number = todayDay(),
): Sprint | null {
	const all = dated(sprints);
	const active = all
		.filter((s) => s.sprint.status === "active")
		.sort((a, b) => a.end - b.end);
	if (active.length) return active[0].sprint;

	const next = all
		.filter((s) => s.sprint.status === "planned" && s.end >= today)
		.sort((a, b) => a.start - b.start);
	if (next.length) return next[0].sprint;

	const finished = all
		.filter((s) => s.sprint.status === "completed")
		.sort((a, b) => b.end - a.end);
	return finished[0]?.sprint ?? null;
}

/**
 * Burndown for one sprint or several together ("All projects"): per day, the
 * planned work left versus the work actually left.
 *
 * Work left on a day is every ticket not yet finished by the end of that day.
 * A ticket counts as finished from the time it was last updated in a Done
 * status, so this is an estimate: the app keeps no daily history.
 */
export function buildProgress(
	sprints: SprintData[],
	today: number = todayDay(),
): Progress | null {
	if (sprints.length === 0) return null;

	const start = Math.min(...sprints.map((s) => s.start));
	const end = Math.max(...sprints.map((s) => s.end));
	const lastDay = Math.round((end - start) / DAY_MS);

	const allTasks = sprints.flatMap((s) => s.tasks);
	const unit = allTasks.some((t) => t.points > 0) ? "points" : "tickets";
	const weight = (t: SprintTask) => (unit === "points" ? t.points : 1);
	const sizes = sprints.map((s) => s.tasks.reduce((n, t) => n + weight(t), 0));
	const total = sizes.reduce((a, b) => a + b, 0);

	const days: DayPoint[] = [];
	for (let day = 0; day <= lastDay; day++) {
		const ms = start + day * DAY_MS;
		const plan = sprints.reduce((sum, s, i) => {
			const length = s.end - s.start;
			const used =
				length === 0 ? (ms < s.end ? 0 : 1) : (ms - s.start) / length;
			return sum + sizes[i] * (1 - Math.min(1, Math.max(0, used)));
		}, 0);
		let left: number | null = null;
		if (ms <= today) {
			const endOfDay = ms + DAY_MS - 1;
			left = allTasks.reduce((n, t) => {
				const doneBy = t.doneAt ? Date.parse(t.doneAt) <= endOfDay : false;
				return doneBy ? n : n + weight(t);
			}, 0);
		}
		days.push({ day, plan: Math.round(plan * 10) / 10, left });
	}

	const todayIndex = Math.min(
		lastDay,
		Math.max(0, Math.round((today - start) / DAY_MS)),
	);
	const known = days.filter((d) => d.left !== null);
	const left = known.length ? (known[known.length - 1].left as number) : total;
	const phase: Phase =
		today < start ? "notStarted" : today > end ? "finished" : "running";
	const delta = left - days[todayIndex].plan;
	const pace: Pace =
		delta > total * ON_TRACK_SHARE
			? "behind"
			: delta < -total * ON_TRACK_SHARE
				? "ahead"
				: "onTrack";

	return {
		unit,
		total,
		left,
		percentDone: total ? Math.round(((total - left) / total) * 100) : 0,
		days,
		todayIndex,
		daysLeft: Math.max(0, Math.round((end - today) / DAY_MS)),
		daysUntilStart: Math.max(0, Math.round((start - today) / DAY_MS)),
		phase,
		pace,
	};
}
