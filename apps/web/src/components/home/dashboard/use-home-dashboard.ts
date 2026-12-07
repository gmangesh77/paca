import { useInfiniteQuery, useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { daysUntilDue } from "@/components/home/due-dates";
import {
	listProjectActivities,
	type ProjectActivity,
} from "@/lib/activity-api";
import {
	countTasks,
	listProjectTaskLinks,
	type Task,
	waitingTasksQueryOptions,
} from "@/lib/interaction-api";
import {
	type Project,
	projectsLookupInfiniteQueryOptions,
	type TaskStatus,
	taskStatusesQueryOptions,
} from "@/lib/project-api";
import {
	buildStageStats,
	isUnassigned,
	pickStartHere,
	sortByUrgency,
	summarize,
	toTicket,
} from "./stage";
import type { DashboardTicket, DoneCount, PulseEntry } from "./types";

/** Most projects whose finished tickets are counted, to bound the requests. */
const DONE_COUNT_PROJECTS = 30;
const PULSE_PROJECTS = 3;
const PULSE_ENTRIES = 15;
const NO_STATUSES: TaskStatus[] = [];
/** A ticket created without a status still needs doing, so it counts as To do. */
const NO_STATUS = { category: "todo", name: "No status" } as TaskStatus;
const NO_LINKS: { source_task_id: string; target_task_id: string }[] = [];

function combineStatuses(results: { data?: TaskStatus[] }[]) {
	return new Map(
		results.flatMap((r) => r.data ?? NO_STATUSES).map((s) => [s.id, s]),
	);
}

function combineStatusLists(results: { data?: TaskStatus[] }[]) {
	return results.map((r) => r.data ?? NO_STATUSES);
}

function combineCounts(
	results: { data?: number; isPending: boolean; isError: boolean }[],
) {
	return {
		counts: results.map((r) => r.data ?? 0),
		pending: results.some((r) => r.isPending),
		failed: results.length > 0 && results.every((r) => r.isError),
	};
}

function combineLinks(
	results: { data?: { source_task_id: string; target_task_id: string }[] }[],
) {
	return results.flatMap((r) => r.data ?? NO_LINKS);
}

const IS_AI_ORIGIN = new Set(["agent", "jev", "automation"]);

function describe(a: ProjectActivity): string {
	const verb = a.activity_type.split(".").pop() ?? a.activity_type;
	const past: Record<string, string> = {
		created: "created",
		updated: "updated",
		deleted: "deleted",
		comment: "commented on",
		moved: "moved",
	};
	return `${past[verb] ?? verb} ${a.entity_title}`;
}

/** How many open tickets to scan for ones nobody is assigned to (API max). */
const UNASSIGNED_SCAN_SIZE = 100;

/**
 * Everything the Home dashboard shows beyond the existing My Tasks / Waiting
 * widgets, assembled from existing APIs.
 *
 * "Needs your attention" is for admins only and lists open tickets that have
 * no assignee, so `isAdmin` gates every request that feeds it. A ticket that
 * is assigned to anyone, including the viewer, never appears there.
 * Only the pieces listed in mock-data.ts are sample data.
 */
export function useHomeDashboard({ isAdmin }: { isAdmin: boolean }) {
	const waiting = useQuery({
		...waitingTasksQueryOptions(UNASSIGNED_SCAN_SIZE),
		enabled: isAdmin,
	});
	const projectsQ = useInfiniteQuery(projectsLookupInfiniteQueryOptions());

	// The id → project lookup needs every page; drain them in the background.
	const { hasNextPage, isFetchingNextPage, fetchNextPage } = projectsQ;
	useEffect(() => {
		if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
	}, [hasNextPage, isFetchingNextPage, fetchNextPage]);

	const projects = useMemo<Project[]>(
		() => projectsQ.data?.pages.flatMap((p) => p.items) ?? [],
		[projectsQ.data],
	);

	// Every open ticket the viewer can see, and the unassigned subset.
	const openTasks = useMemo<Task[]>(
		() => (isAdmin ? (waiting.data?.items ?? []) : []),
		[isAdmin, waiting.data],
	);
	const tasks = useMemo<Task[]>(
		() => openTasks.filter(isUnassigned),
		[openTasks],
	);

	const projectIds = useMemo(
		() => [...new Set(tasks.map((t) => t.project_id))],
		[tasks],
	);

	const statusById = useQueries({
		queries: projectIds.map((id) => taskStatusesQueryOptions(id)),
		combine: combineStatuses,
	});

	// A ticket counts as blocked when an open ticket we can see blocks it.
	// Done tickets are not loaded, so a blocker outside this set is ignored
	// rather than guessed at.
	const links = useQueries({
		queries: projectIds.map((id) => ({
			queryKey: ["projects", id, "task-links", "blocks"],
			queryFn: () => listProjectTaskLinks(id, "blocks"),
			staleTime: 60_000,
			retry: false,
		})),
		combine: combineLinks,
	});

	// Finished tickets are left out of the lists above, so they are counted
	// instead: per project, the tickets in its Done-category statuses, via the
	// count endpoint (no rows fetched).
	const countedProjects = useMemo(
		() => (isAdmin ? projects.slice(0, DONE_COUNT_PROJECTS) : []),
		[isAdmin, projects],
	);
	const statusLists = useQueries({
		queries: countedProjects.map((p) => taskStatusesQueryOptions(p.id)),
		combine: combineStatusLists,
	});
	const doneTargets = useMemo(
		() =>
			countedProjects.flatMap((p, i) => {
				const ids = (statusLists[i] ?? NO_STATUSES)
					.filter((s) => s.category === "done")
					.map((s) => s.id);
				return ids.length ? [{ projectId: p.id, ids }] : [];
			}),
		[countedProjects, statusLists],
	);
	const statusesPending = useMemo(
		() =>
			countedProjects.length > 0 && statusLists.every((l) => l.length === 0),
		[countedProjects, statusLists],
	);
	const doneCounts = useQueries({
		queries: doneTargets.map((t) => ({
			queryKey: ["home", "done-count", t.projectId, t.ids.join(",")],
			queryFn: () => countTasks(t.projectId, { statusIds: t.ids }),
			staleTime: 60_000,
			retry: false,
		})),
		combine: combineCounts,
	});
	const done = useMemo<DoneCount>(
		() => ({
			count: doneCounts.counts.reduce((a, b) => a + b, 0),
			pending: projectsQ.isPending || statusesPending || doneCounts.pending,
			failed: doneCounts.failed,
			partial: projects.length > DONE_COUNT_PROJECTS,
		}),
		[doneCounts, projectsQ.isPending, statusesPending, projects.length],
	);

	const tickets = useMemo<DashboardTicket[]>(() => {
		const openIds = new Set(openTasks.map((t) => t.id));
		const blockedIds = new Set(
			links
				.filter((l) => openIds.has(l.source_task_id))
				.map((l) => l.target_task_id),
		);
		const prefix = new Map(projects.map((p) => [p.id, p.task_id_prefix]));
		const out: DashboardTicket[] = [];
		for (const task of tasks) {
			const ticket = toTicket(
				task,
				task.status_id ? statusById.get(task.status_id) : NO_STATUS,
				prefix.get(task.project_id),
				blockedIds.has(task.id),
				daysUntilDue(task.due_date),
			);
			if (ticket && ticket.stage !== "adapt") out.push(ticket);
		}
		return sortByUrgency(out);
	}, [tasks, openTasks, links, projects, statusById]);

	const pulseProjects = projects.slice(0, PULSE_PROJECTS);
	const pulse = useQueries({
		queries: pulseProjects.map((p) => ({
			queryKey: ["home", "pulse", p.id],
			queryFn: () => listProjectActivities(p.id),
			staleTime: 60_000,
			retry: false,
		})),
		combine: (results) => ({
			isPending: results.length > 0 && results.every((r) => r.isPending),
			isError: results.length > 0 && results.every((r) => r.isError),
			items: results.flatMap((r) => r.data?.items ?? []),
		}),
	});

	const pulseEntries = useMemo<PulseEntry[]>(
		() =>
			pulse.items
				.filter((a) => a.origin !== "system")
				.sort((a, b) => b.created_at.localeCompare(a.created_at))
				.slice(0, PULSE_ENTRIES)
				.map((a) => ({
					id: a.id,
					actorName: a.actor_name || a.actor_username,
					isAgent: IS_AI_ORIGIN.has(a.origin),
					text: describe(a),
					at: a.created_at,
				})),
		[pulse.items],
	);

	return {
		isLoading: isAdmin
			? waiting.isPending || projectsQ.isPending
			: projectsQ.isPending,
		isError: isAdmin && waiting.isError,
		refetch: () => {
			void waiting.refetch();
		},
		projects,
		tickets,
		summary: summarize(tickets),
		stageStats: buildStageStats(tickets, done),
		donePartial: done.partial,
		startHere: pickStartHere(tickets),
		pulse: {
			entries: pulseEntries,
			isLoading: pulse.isPending,
			isError: pulse.isError,
		},
	};
}
