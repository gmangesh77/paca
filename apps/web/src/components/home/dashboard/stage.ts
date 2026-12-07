import type { Task } from "@/lib/interaction-api";
import type { TaskStatus } from "@/lib/project-api";
import type {
	DashboardTicket,
	DoneCount,
	Stage,
	StageStat,
	StartHere,
	StartHereReason,
} from "./types";
import { STAGES } from "./types";

const REVIEW_NAME = /review|qa\b|test|verif|check/i;

/**
 * Maps a project status onto the Plan → Act → Check → Adapt cycle.
 *
 * Projects only have status *categories* (backlog … done); there is no
 * "review" category, so Check is recognised by the status name until the
 * backend offers one (see mock-data.ts BACKEND_NEEDS).
 */
export function stageOfStatus(
	status: Pick<TaskStatus, "category" | "name">,
): Stage {
	if (status.category === "done") return "adapt";
	if (REVIEW_NAME.test(status.name)) return "check";
	if (status.category === "inprogress" || status.category === "todo")
		return "act";
	return "plan";
}

/** "Needs your attention" lists only tickets nobody is assigned to. */
export function isUnassigned(task: Pick<Task, "assignee_ids">): boolean {
	return !task.assignee_ids?.length;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function ageInDays(iso: string, now: Date = new Date()): number {
	const t = new Date(iso).getTime();
	if (Number.isNaN(t)) return 0;
	return Math.max(0, Math.floor((now.getTime() - t) / DAY_MS));
}

export function buildStageStats(
	tickets: DashboardTicket[],
	done: DoneCount,
): StageStat[] {
	const open = tickets.length || 1;
	return STAGES.map((stage) => {
		if (stage === "adapt") {
			const known = !done.pending && !done.failed;
			return {
				stage,
				count: known ? done.count : 0,
				percent: known
					? Math.round((done.count / (done.count + tickets.length || 1)) * 100)
					: 0,
				pending: done.pending,
				unavailable: done.failed,
			};
		}
		const count = tickets.filter((t) => t.stage === stage).length;
		return { stage, count, percent: Math.round((count / open) * 100) };
	});
}

/** Higher = more urgent. Overdue beats blocked beats waiting-for-review. */
function urgency(t: DashboardTicket, now: Date): number {
	let score = t.importance;
	if (t.dueInDays !== null && t.dueInDays < 0) score += 100 + -t.dueInDays;
	if (t.blocked) score += 60;
	if (t.stage === "check") score += 30;
	score += Math.min(ageInDays(t.updatedAt, now), 30);
	return score;
}

export function sortByUrgency(
	tickets: DashboardTicket[],
	now: Date = new Date(),
): DashboardTicket[] {
	return [...tickets].sort((a, b) => urgency(b, now) - urgency(a, now));
}

export function pickStartHere(
	tickets: DashboardTicket[],
	now: Date = new Date(),
): StartHere | null {
	const [top] = sortByUrgency(tickets, now);
	if (!top) return null;
	let reason: StartHereReason = "stale";
	if (top.dueInDays !== null && top.dueInDays < 0) reason = "overdue";
	else if (top.blocked) reason = "blocked";
	else if (top.stage === "check") reason = "review";
	return { ticket: top, reason };
}

export function summarize(tickets: DashboardTicket[]) {
	return {
		blocked: tickets.filter((t) => t.blocked).length,
		overdue: tickets.filter((t) => t.dueInDays !== null && t.dueInDays < 0)
			.length,
		review: tickets.filter((t) => t.stage === "check").length,
	};
}

/** Task → ticket, or null when its status isn't known yet. */
export function toTicket(
	task: Task,
	status: TaskStatus | undefined,
	prefix: string | undefined,
	blocked: boolean,
	dueInDays: number | null,
): DashboardTicket | null {
	if (!status) return null;
	const person = task.assignees?.[0];
	return {
		id: task.id,
		projectId: task.project_id,
		key: `${prefix ?? "#"}${prefix ? "-" : ""}${task.task_number}`,
		title: task.title,
		stage: stageOfStatus(status),
		statusName: status.name,
		statusColor: status.color,
		assignee: person
			? {
					name: person.full_name || person.username,
					isAgent: person.member_type === "agent",
				}
			: null,
		updatedAt: task.updated_at,
		dueDate: task.due_date ?? null,
		dueInDays,
		blocked,
		importance: task.importance,
	};
}
