import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTask } from "@/lib/interaction-api";
import type { TaskStatus } from "@/lib/project-api";
import { stageOfStatus } from "./stage";

/** The first status of the Plan stage (backlog / refinement / ready). */
export function planStatusId(statuses: TaskStatus[] | undefined) {
	return [...(statuses ?? [])]
		.sort((a, b) => a.position - b.position)
		.find((s) => stageOfStatus(s) === "plan")?.id;
}

export function useCreateTicket(onCreated?: () => void) {
	const queryClient = useQueryClient();
	return useMutation({
		meta: { success: "created", subject: "task" },
		mutationFn: (v: {
			projectId: string;
			title: string;
			statusId?: string | null;
		}) => createTask(v.projectId, { title: v.title, status_id: v.statusId }),
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ["users", "me"] });
			onCreated?.();
		},
	});
}
