import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { type Project, taskStatusesQueryOptions } from "@/lib/project-api";
import { planStatusId, useCreateTicket } from "./use-create-ticket";

export function NewTicketDialog({
	open,
	onOpenChange,
	projects,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	projects: Project[];
}) {
	const { t } = useTranslation("shared");
	const titleId = useId();
	const projectId = useId();
	const [title, setTitle] = useState("");
	const [project, setProject] = useState("");
	const activeProject = project || projects[0]?.id || "";
	const statuses = useQuery({
		...taskStatusesQueryOptions(activeProject),
		enabled: open && Boolean(activeProject),
	});
	const create = useCreateTicket(() => {
		setTitle("");
		onOpenChange(false);
	});
	const canSubmit =
		title.trim() !== "" && activeProject !== "" && !create.isPending;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="top-1/2 -translate-y-1/2 sm:max-w-md">
				<DialogHeader>
					<DialogTitle className="font-[Syne]">
						{t("home.dashboard.newTicket.title")}
					</DialogTitle>
					<DialogDescription>
						{t("home.dashboard.newTicket.description")}
					</DialogDescription>
				</DialogHeader>
				<form
					className="space-y-4"
					onSubmit={(e) => {
						e.preventDefault();
						if (!canSubmit) return;
						create.mutate({
							projectId: activeProject,
							title: title.trim(),
							statusId: planStatusId(statuses.data),
						});
					}}
				>
					<div className="space-y-1.5">
						<Label htmlFor={projectId}>
							{t("home.dashboard.newTicket.project")}
						</Label>
						<select
							id={projectId}
							value={activeProject}
							onChange={(e) => setProject(e.target.value)}
							className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							{projects.map((p) => (
								<option key={p.id} value={p.id}>
									{p.name}
								</option>
							))}
						</select>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor={titleId}>
							{t("home.dashboard.newTicket.ticketTitle")}
						</Label>
						<Input
							id={titleId}
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							autoFocus
						/>
					</div>
					{create.isError ? (
						<p role="alert" className="text-xs text-destructive">
							{t("home.dashboard.newTicket.error")}
						</p>
					) : null}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => onOpenChange(false)}
						>
							{t("home.dashboard.newTicket.cancel")}
						</Button>
						<Button type="submit" size="sm" disabled={!canSubmit}>
							{create.isPending ? (
								<Spinner aria-hidden="true" className="size-3.5" />
							) : null}
							{t("home.dashboard.newTicket.create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
