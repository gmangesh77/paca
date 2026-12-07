import { describe, expect, it } from "vitest";
import type { Sprint } from "@/lib/interaction-api";
import { sampleSprint } from "./mock-data";
import {
	buildProgress,
	pickSprint,
	type SprintData,
	toDay,
} from "./sprint-progress";

const d = (iso: string) => toDay(iso) as number;

function sprint(over: Partial<Sprint> & { id: string }): Sprint {
	return {
		project_id: "p",
		name: over.id,
		status: "planned",
		start_date: "2026-12-01",
		end_date: "2026-12-14",
		created_at: "",
		updated_at: "",
		...over,
	};
}

describe("pickSprint", () => {
	const today = d("2026-12-07");

	it("prefers the active sprint", () => {
		const picked = pickSprint(
			[
				sprint({ id: "old", status: "completed", end_date: "2026-11-30" }),
				sprint({ id: "now", status: "active" }),
				sprint({
					id: "next",
					start_date: "2026-12-15",
					end_date: "2026-12-28",
				}),
			],
			today,
		);
		expect(picked?.id).toBe("now");
	});

	it("moves on to the next planned sprint once the active one is completed", () => {
		const picked = pickSprint(
			[
				sprint({ id: "done", status: "completed" }),
				sprint({
					id: "later",
					start_date: "2026-12-29",
					end_date: "2027-01-11",
				}),
				sprint({
					id: "next",
					start_date: "2026-12-15",
					end_date: "2026-12-28",
				}),
			],
			today,
		);
		expect(picked?.id).toBe("next");
	});

	it("falls back to the latest finished sprint, and ignores undated ones", () => {
		const picked = pickSprint(
			[
				sprint({
					id: "a",
					status: "completed",
					end_date: "2026-10-01",
					start_date: "2026-09-15",
				}),
				sprint({
					id: "b",
					status: "completed",
					end_date: "2026-11-15",
					start_date: "2026-11-01",
				}),
				sprint({
					id: "undated",
					status: "active",
					start_date: null,
					end_date: null,
				}),
			],
			today,
		);
		expect(picked?.id).toBe("b");
		expect(pickSprint([], today)).toBeNull();
	});
});

function data(
	tasks: SprintData["tasks"],
	over: Partial<SprintData> = {},
): SprintData {
	return {
		id: "s",
		projectId: "p",
		name: "S",
		start: d("2026-12-01"),
		end: d("2026-12-11"),
		tasks,
		...over,
	};
}

describe("buildProgress", () => {
	it("plans a straight line from all the work down to zero", () => {
		const p = buildProgress(
			[data([{ points: 10, doneAt: null }])],
			d("2026-12-01"),
		);
		expect(p?.days[0].plan).toBe(10);
		expect(p?.days[5].plan).toBe(5);
		expect(p?.days[10].plan).toBe(0);
	});

	it("counts work as done from the day it was finished", () => {
		const p = buildProgress(
			[
				data([
					{ points: 6, doneAt: "2026-12-03T10:00:00Z" },
					{ points: 4, doneAt: null },
				]),
			],
			d("2026-12-05"),
		);
		expect(p?.days[1].left).toBe(10);
		expect(p?.days[2].left).toBe(4);
		expect(p?.days[6]?.left).toBeNull();
		expect(p?.left).toBe(4);
		expect(p?.percentDone).toBe(60);
	});

	it("rates the pace in plain terms", () => {
		const tasks = [
			{ points: 5, doneAt: null },
			{ points: 5, doneAt: null },
		];
		expect(buildProgress([data(tasks)], d("2026-12-09"))?.pace).toBe("behind");
		const done = [
			{ points: 5, doneAt: "2026-12-02T00:00:00Z" },
			{ points: 5, doneAt: "2026-12-02T00:00:00Z" },
		];
		expect(buildProgress([data(done)], d("2026-12-04"))?.pace).toBe("ahead");
	});

	it("counts tickets when none has points", () => {
		const p = buildProgress(
			[
				data([
					{ points: 0, doneAt: null },
					{ points: 0, doneAt: "2026-12-02T00:00:00Z" },
				]),
			],
			d("2026-12-05"),
		);
		expect(p?.unit).toBe("tickets");
		expect(p?.total).toBe(2);
		expect(p?.left).toBe(1);
	});

	it("adds several sprints together for All projects", () => {
		const p = buildProgress(
			[
				data([{ points: 8, doneAt: null }]),
				data([{ points: 2, doneAt: null }], {
					id: "t",
					start: d("2026-12-03"),
					end: d("2026-12-13"),
				}),
			],
			d("2026-12-03"),
		);
		expect(p?.total).toBe(10);
		expect(p?.days).toHaveLength(13);
	});

	it("reports a sprint that has not started or has finished", () => {
		const t = [{ points: 3, doneAt: null }];
		const before = buildProgress([data(t)], d("2026-11-28"));
		expect(before?.phase).toBe("notStarted");
		expect(before?.daysUntilStart).toBe(3);
		expect(before?.left).toBe(3);
		expect(buildProgress([data(t)], d("2026-12-20"))?.phase).toBe("finished");
		expect(buildProgress([], d("2026-12-20"))).toBeNull();
	});
});

describe("example sprint", () => {
	it("shows 18 of 42 points left, on track, on day 6 of 10", () => {
		const today = d("2026-12-07");
		const p = buildProgress([sampleSprint(today)], today);
		expect(p?.total).toBe(42);
		expect(p?.left).toBe(18);
		expect(p?.pace).toBe("onTrack");
		expect(p?.phase).toBe("running");
		expect(p?.daysLeft).toBe(4);
		expect(p?.days).toHaveLength(11);
	});
});
