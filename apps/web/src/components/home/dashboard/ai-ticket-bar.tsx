import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { type Project, taskStatusesQueryOptions } from "@/lib/project-api";
import { draftTicketFromPrompt } from "./mock-data";
import type { TicketDraft } from "./types";
import { planStatusId, useCreateTicket } from "./use-create-ticket";

/**
 * Dark purple "describe it" bar. The draft is SAMPLE behaviour (see
 * mock-data.ts); "Add to Plan" really creates the ticket in the chosen
 * project's first Plan-stage status. Priority and suggested assignee are shown
 * but not saved, because the create call here can't set them yet.
 */
export function AiTicketBar({
	projects,
	canCreate,
	suggestedAssignee,
}: {
	projects: Project[];
	canCreate: boolean;
	suggestedAssignee: string;
}) {
	const { t } = useTranslation("shared");
	const inputId = useId();
	const projectId = useId();
	const [text, setText] = useState("");
	const [draft, setDraft] = useState<TicketDraft | null>(null);
	const [drafting, setDrafting] = useState(false);
	const [error, setError] = useState(false);
	const [project, setProject] = useState("");
	const activeProject = project || projects[0]?.id || "";

	const statuses = useQuery({
		...taskStatusesQueryOptions(activeProject),
		enabled: Boolean(activeProject && draft),
	});
	const create = useCreateTicket(() => {
		setDraft(null);
		setText("");
	});

	async function runDraft() {
		setError(false);
		setDrafting(true);
		try {
			setDraft(await draftTicketFromPrompt(text, suggestedAssignee));
		} catch {
			setDraft(null);
			setError(true);
		} finally {
			setDrafting(false);
		}
	}

	return (
		<section
			aria-label={t("home.dashboard.ai.title")}
			className="home-hero relative isolate overflow-hidden rounded-2xl border border-white/10 p-5 text-white shadow-xl shadow-black/10"
		>
			<div
				aria-hidden="true"
				className="home-orb home-orb-a !right-[-6rem] !top-[-10rem] !size-72 !opacity-30"
			/>
			<div className="relative flex items-center gap-2">
				<Sparkles className="size-4 text-primary" aria-hidden="true" />
				<h2 className="font-[Syne] text-sm font-bold">
					{t("home.dashboard.ai.title")}
				</h2>
				<span className="rounded bg-white/10 px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-white/70">
					{t("home.dashboard.ai.sample")}
				</span>
			</div>
			<form
				className="relative mt-3 flex flex-col gap-2 sm:flex-row"
				onSubmit={(e) => {
					e.preventDefault();
					if (text.trim() && !drafting) void runDraft();
				}}
			>
				<label htmlFor={inputId} className="sr-only">
					{t("home.dashboard.ai.label")}
				</label>
				<input
					id={inputId}
					value={text}
					onChange={(e) => setText(e.target.value)}
					placeholder={t("home.dashboard.ai.placeholder")}
					className="h-9 min-w-0 flex-1 rounded-lg border border-white/20 bg-white/10 px-3 text-sm text-white placeholder:text-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
				/>
				<Button
					type="submit"
					size="sm"
					disabled={!text.trim() || drafting}
					className="h-9 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
				>
					{drafting ? (
						<Spinner aria-hidden="true" className="size-3.5" />
					) : null}
					{drafting
						? t("home.dashboard.ai.drafting")
						: t("home.dashboard.ai.draft")}
				</Button>
			</form>
			{error ? (
				<p role="alert" className="mt-2 text-xs text-red-200">
					{t("home.dashboard.ai.error")}
				</p>
			) : null}

			{draft ? (
				<div className="mt-3 rounded-lg border border-white/15 bg-white/5 p-3">
					<p className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
						{t("home.dashboard.ai.preview")}
					</p>
					<p className="mt-1 text-sm font-medium">{draft.title}</p>
					<dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/80">
						<div className="flex gap-1">
							<dt className="text-primary">
								{t("home.dashboard.ai.priority")}
							</dt>
							<dd>{t(`home.dashboard.priority.${draft.priority}`)}</dd>
						</div>
						<div className="flex gap-1">
							<dt className="text-primary">
								{t("home.dashboard.ai.assignee")}
							</dt>
							<dd>{draft.assignee}</dd>
						</div>
						<div className="flex gap-1">
							<dt className="text-primary">{t("home.dashboard.ai.stage")}</dt>
							<dd>{t(`home.dashboard.stages.${draft.stage}.name`)}</dd>
						</div>
					</dl>
					<div className="mt-3 flex flex-wrap items-center gap-2">
						<label htmlFor={projectId} className="sr-only">
							{t("home.dashboard.ai.project")}
						</label>
						<select
							id={projectId}
							value={activeProject}
							onChange={(e) => setProject(e.target.value)}
							className="h-8 max-w-48 rounded-md border border-white/20 bg-slate-900 px-2 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
						>
							{projects.map((p) => (
								<option key={p.id} value={p.id}>
									{p.name}
								</option>
							))}
						</select>
						<Button
							size="sm"
							className="h-8 bg-primary text-primary-foreground hover:bg-primary/90"
							disabled={
								!canCreate ||
								!activeProject ||
								statuses.isPending ||
								create.isPending
							}
							onClick={() =>
								create.mutate({
									projectId: activeProject,
									title: draft.title,
									statusId: planStatusId(statuses.data),
								})
							}
						>
							{create.isPending ? (
								<Spinner aria-hidden="true" className="size-3.5" />
							) : null}
							{t("home.dashboard.ai.addToPlan")}
						</Button>
						<Button
							size="sm"
							variant="ghost"
							className="h-8 text-white/80 hover:bg-white/10 hover:text-white"
							onClick={() => setDraft(null)}
						>
							{t("home.dashboard.ai.discard")}
						</Button>
						{create.isError ? (
							<span role="alert" className="text-xs text-red-200">
								{t("home.dashboard.ai.createError")}
							</span>
						) : null}
					</div>
				</div>
			) : null}
		</section>
	);
}
