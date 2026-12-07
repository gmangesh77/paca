import { useInfiniteQuery, useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { daysUntilDue } from "@/components/home/due-dates";
import {
	listProjectActivities,
	type ProjectActivity,
} from "@/lib/activity-api";
import {
	assignedTasksQueryOptions,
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
import { SAMPLE_ADAPT_DONE_LAST_7_DAYS } from "./mock-data";
import {
	buildStageStats,
	pickStartHere,
	sortByUrgency,
	summarize,
	toTicket,
} from "./stage";
import type { DashboardTicket, PulseEntry } from "./types";

const PULSE_PROJECTS = 3;
const PULSE_ENTRIES = 8;
const NO_STATUSES: TaskStatus[] = [];
const NO_LINKS: { source_task_id: string; target_task_id: string }[] = [];

function combineStatuses(results: { data?: TaskStatus[] }[]) {
	return new Map(
		results.flatMap((r) => r.data ?? NO_STATUSES).map((s) => [s.id, s]),
	);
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

/**
 * Everything the new Home dashboard shows, assembled from existing APIs:
 * assigned + waiting tickets (cross-project), per-project statuses, "blocks"
 * links and per-project activity. Only the pieces listed in mock-data.ts are
 * sample data.
 */
export function useHomeDashboard() {
	const assigned = useInfiniteQuery(assignedTasksQueryOptions());
	const waiting = useQuery(waitingTasksQueryOptions(10));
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

	const tasks = useMemo<Task[]>(() => {
		const byId = new Map<string, Task>();
		for (const page of assigned.data?.pages ?? [])
			for (const t of page.items) byId.set(t.id, t);
		for (const t of waiting.data?.items ?? [])
			if (!byId.has(t.id)) byId.set(t.id, t);
		return [...byId.values()];
	}, [assigned.data, waiting.data]);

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

	const tickets = useMemo<DashboardTicket[]>(() => {
		const openIds = new Set(tasks.map((t) => t.id));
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
				task.status_id ? statusById.get(task.status_id) : undefined,
				prefix.get(task.project_id),
				blockedIds.has(task.id),
				daysUntilDue(task.due_date),
			);
			if (ticket && ticket.stage !== "adapt") out.push(ticket);
		}
		return sortByUrgency(out);
	}, [tasks, links, projects, statusById]);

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
		isLoading: assigned.isPending || waiting.isPending || projectsQ.isPending,
		isError: assigned.isError,
		refetch: () => {
			void assigned.refetch();
			void waiting.refetch();
		},
		projects,
		tickets,
		summary: summarize(tickets),
		stageStats: buildStageStats(tickets, SAMPLE_ADAPT_DONE_LAST_7_DAYS),
		startHere: pickStartHere(tickets),
		pulse: {
			entries: pulseEntries,
			isLoading: pulse.isPending,
			isError: pulse.isError,
		},
	};
}
