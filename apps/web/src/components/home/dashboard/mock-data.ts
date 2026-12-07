/**
 * ──────────────────────────────────────────────────────────────────────────
 *  MOCK / SAMPLE DATA — NOT FROM THE API
 * ──────────────────────────────────────────────────────────────────────────
 * Everything exported from this file stands in for backend support that does
 * not exist yet. Components that show it label it "Sample". Replace each
 * function with a real query when its endpoint ships.
 *
 * BACKEND_NEEDS
 *  1. AI ticket drafting — POST /ai/ticket-draft { text, project_id? }
 *     → { title, priority, suggested_assignee_id, stage }.
 *     Until then draftTicketFromPrompt() fakes it, and priority/assignee are
 *     shown in the preview but NOT saved (createTask has no priority or
 *     resolved-assignee input from here).
 *  2. Sprint burndown — GET /sprints/:id/burndown
 *     → daily { date, remaining_points } plus the ideal line.
 *  3. Check stage — a "review" status category (or per-project stage
 *     mapping) so stage.ts need not guess from status names.
 *  4. Adapt count — tickets done in the last N days across projects
 *     (listed tasks exclude done-category tasks).
 *  5. Workspace-wide activity feed — today the pulse feed reads the
 *     per-project activity API for the first few projects only.
 */
import type { BurndownPoint, Priority, Stage, TicketDraft } from "./types";

export const SAMPLE_ADAPT_DONE_LAST_7_DAYS = 6;

export const SAMPLE_SPRINT = {
	name: "Sprint 12",
	daysTotal: 10,
	daysElapsed: 6,
	pointsTotal: 42,
};

export function sampleBurndown(): BurndownPoint[] {
	const { daysTotal, daysElapsed, pointsTotal } = SAMPLE_SPRINT;
	// Hand-written remaining points so the chart shows a believable wobble.
	const actual = [42, 40, 40, 35, 31, 29, 26];
	return Array.from({ length: daysTotal + 1 }, (_, day) => ({
		day,
		ideal: Math.round(pointsTotal * (1 - day / daysTotal)),
		actual: day <= daysElapsed ? (actual[day] ?? null) : null,
	}));
}

const PRIORITY_WORDS: [RegExp, Priority][] = [
	[/urgent|asap|critical|outage|down|broken|crash/i, "critical"],
	[/important|soon|blocker|regression|fails?/i, "high"],
	[/nice to have|later|someday|cleanup|polish/i, "low"],
];

const STAGE_WORDS: [RegExp, Stage][] = [
	[/review|verify|qa\b|test/i, "check"],
	[/retro|improve|follow.?up/i, "adapt"],
	[/fix|build|implement|add|create|update/i, "act"],
];

/** Fake "AI": derives a draft from the prompt after a short delay. */
export async function draftTicketFromPrompt(
	prompt: string,
	suggestedAssignee: string,
): Promise<TicketDraft> {
	await new Promise((resolve) => setTimeout(resolve, 700));
	const text = prompt.trim().replace(/\s+/g, " ");
	if (!text) throw new Error("empty_prompt");
	const title = text.charAt(0).toUpperCase() + text.slice(1, 90);
	return {
		title: text.length > 90 ? `${title}…` : title,
		priority: PRIORITY_WORDS.find(([re]) => re.test(text))?.[1] ?? "medium",
		assignee: suggestedAssignee,
		stage: STAGE_WORDS.find(([re]) => re.test(text))?.[1] ?? "plan",
	};
}
