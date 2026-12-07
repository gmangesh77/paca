import { describe, expect, it } from "vitest";
import {
	buildStageStats,
	pickStartHere,
	sortByUrgency,
	stageOfStatus,
	summarize,
} from "./stage";
import type { DashboardTicket } from "./types";

function ticket(over: Partial<DashboardTicket>): DashboardTicket {
	return {
		id: "t",
		projectId: "p",
		key: "PAC-1",
		title: "A ticket",
		stage: "act",
		statusName: "In progress",
		assignee: null,
		updatedAt: new Date().toISOString(),
		dueDate: null,
		dueInDays: null,
		blocked: false,
		importance: 0,
		...over,
	};
}

describe("stageOfStatus", () => {
	it("maps status categories onto the cycle", () => {
		expect(stageOfStatus({ category: "backlog", name: "Backlog" })).toBe(
			"plan",
		);
		expect(stageOfStatus({ category: "ready", name: "Ready" })).toBe("plan");
		expect(stageOfStatus({ category: "todo", name: "To do" })).toBe("act");
		expect(stageOfStatus({ category: "inprogress", name: "Doing" })).toBe(
			"act",
		);
		expect(stageOfStatus({ category: "done", name: "Done" })).toBe("adapt");
	});

	it("recognises review-like names as Check", () => {
		expect(stageOfStatus({ category: "inprogress", name: "In Review" })).toBe(
			"check",
		);
		expect(stageOfStatus({ category: "todo", name: "QA" })).toBe("check");
	});
});

describe("urgency", () => {
	it("puts overdue before blocked before review before the rest", () => {
		const overdue = ticket({ id: "o", dueInDays: -2 });
		const blocked = ticket({ id: "b", blocked: true });
		const review = ticket({ id: "r", stage: "check" });
		const plain = ticket({ id: "p" });
		const sorted = sortByUrgency([plain, review, blocked, overdue]);
		expect(sorted.map((t) => t.id)).toEqual(["o", "b", "r", "p"]);
	});

	it("explains why the top ticket was picked", () => {
		expect(pickStartHere([ticket({ dueInDays: -1 })])?.reason).toBe("overdue");
		expect(pickStartHere([ticket({ blocked: true })])?.reason).toBe("blocked");
		expect(pickStartHere([ticket({ stage: "check" })])?.reason).toBe("review");
		expect(pickStartHere([ticket({})])?.reason).toBe("stale");
		expect(pickStartHere([])).toBeNull();
	});
});

describe("summaries", () => {
	it("counts blocked, overdue and review tickets", () => {
		const all = [
			ticket({ blocked: true }),
			ticket({ dueInDays: -3 }),
			ticket({ dueInDays: 2 }),
			ticket({ stage: "check" }),
		];
		expect(summarize(all)).toEqual({ blocked: 1, overdue: 1, review: 1 });
	});

	it("builds per-stage counts, flagging Adapt as sample", () => {
		const stats = buildStageStats(
			[
				ticket({ stage: "plan" }),
				ticket({ stage: "act" }),
				ticket({ stage: "act" }),
			],
			4,
		);
		expect(stats.map((s) => s.count)).toEqual([1, 2, 0, 4]);
		expect(stats.find((s) => s.stage === "adapt")?.isSample).toBe(true);
		expect(stats.find((s) => s.stage === "act")?.percent).toBe(67);
	});
});
