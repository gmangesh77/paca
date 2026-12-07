import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";
import { listAllTasks, listSprints, type Task } from "@/lib/interaction-api";
import { type Project, taskStatusesQueryOptions } from "@/lib/project-api";
import { sampleSprint } from "./mock-data";
import {
	buildProgress,
	pickSprint,
	type SprintData,
	toDay,
	todayDay,
} from "./sprint-progress";

/** Selection value that shows example data instead of a real project. */
export const DEMO_SELECTION = "demo";

/** "All projects" looks at this many projects at most, to bound requests. */
const ALL_PROJECTS_LIMIT = 15;
const TASK_PAGE_SIZE = 100;
/** 5 pages of 100: sprints bigger than this are charted from the first 500. */
const TASK_PAGES_MAX = 5;

async function loadSprintTasks(
	projectId: string,
	sprintId: string,
): Promise<Task[]> {
	const out: Task[] = [];
	let cursor: string | undefined;
	for (let page = 0; page < TASK_PAGES_MAX; page++) {
		const res = await listAllTasks(projectId, {
			sprintId,
			pageSize: TASK_PAGE_SIZE,
			cursor,
		});
		out.push(...res.items);
		if (!res.next_cursor) break;
		cursor = res.next_cursor;
	}
	return out;
}

// Module-level so TanStack can memoise it: one result per query, plus whether
// any is still loading or all of them failed.
function combineAll<T>(
	results: { data?: T; isPending: boolean; isError: boolean }[],
) {
	return {
		data: results.map((r) => r.data),
		pending: results.some((r) => r.isPending),
		failed: results.length > 0 && results.every((r) => r.isError),
	};
}

/**
 * The sprint chart for one project ("all" = every project together).
 * Each project contributes its current sprint: the active one, then the next
 * planned one once that is completed (see pickSprint).
 */
export function useSprintProgress(projects: Project[], selection: string) {
	const demo = selection === DEMO_SELECTION;
	const targets = useMemo(
		() =>
			demo
				? []
				: selection === "all"
					? projects.slice(0, ALL_PROJECTS_LIMIT)
					: projects.filter((p) => p.id === selection),
		[projects, selection, demo],
	);

	const sprintLists = useQueries({
		queries: targets.map((p) => ({
			queryKey: ["home", "sprints", p.id],
			queryFn: () => listSprints(p.id, { pageSize: 100 }),
			staleTime: 60_000,
			retry: false,
		})),
		combine: combineAll,
	});

	const picked = useMemo(
		() =>
			targets.flatMap((project, i) => {
				const sprint = pickSprint(sprintLists.data[i]?.items ?? []);
				return sprint ? [{ project, sprint }] : [];
			}),
		[targets, sprintLists.data],
	);

	const tasks = useQueries({
		queries: picked.map(({ project, sprint }) => ({
			queryKey: ["home", "sprint-tasks", sprint.id, sprint.updated_at],
			queryFn: () => loadSprintTasks(project.id, sprint.id),
			staleTime: 60_000,
			retry: false,
		})),
		combine: combineAll,
	});
	const statuses = useQueries({
		queries: picked.map(({ project }) => taskStatusesQueryOptions(project.id)),
		combine: combineAll,
	});

	const sprints = useMemo<SprintData[]>(
		() =>
			picked.flatMap(({ project, sprint }, i) => {
				const list = tasks.data[i];
				const known = statuses.data[i];
				const start = toDay(sprint.start_date);
				const end = toDay(sprint.end_date);
				if (!list || !known || start === null || end === null) return [];
				const doneIds = new Set(
					known.filter((s) => s.category === "done").map((s) => s.id),
				);
				return [
					{
						id: sprint.id,
						projectId: project.id,
						name: sprint.name,
						start,
						end,
						tasks: list.map((t) => ({
							points: t.story_points ?? 0,
							doneAt:
								t.status_id && doneIds.has(t.status_id) ? t.updated_at : null,
						})),
					},
				];
			}),
		[picked, tasks.data, statuses.data],
	);

	const real = useMemo(() => buildProgress(sprints), [sprints]);
	const example = useMemo(
		() => (demo ? buildProgress([sampleSprint(todayDay())]) : null),
		[demo],
	);
	if (demo) {
		return {
			isLoading: false,
			isError: false,
			progress: example,
			sprintName: "Example sprint" as string | null,
			sprintCount: 1,
			hasSprint: true,
		};
	}

	const isLoading = sprintLists.pending || tasks.pending || statuses.pending;
	return {
		isLoading,
		isError: sprintLists.failed || tasks.failed,
		progress: real,
		/** Name of the sprint when exactly one is shown. */
		sprintName: sprints.length === 1 ? sprints[0].name : null,
		sprintCount: sprints.length,
		hasSprint: picked.length > 0,
	};
}
