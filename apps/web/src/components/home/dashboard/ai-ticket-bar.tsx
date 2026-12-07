import { useQuery } from "@tanstack/react-query";
import { ArrowUp, Sparkles } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { type Project, taskStatusesQueryOptions } from "@/lib/project-api";
import { draftTicketFromPrompt } from "./mock-data";
import type { TicketDraft } from "./types";
import { planStatusId, useCreateTicket } from "./use-create-ticket";

const EXAMPLES = ["one", "two", "three"] as const;

/**
 * "Describe it" bar. The draft is SAMPLE behaviour (see mock-data.ts);
 * "Add to Plan" really creates the ticket in the chosen project's first
 * Plan-stage status. Priority and suggested assignee are shown but not saved,
 * because the create call here can't set them yet.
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
			className="relative overflow-hidden rounded-2xl border border-primary/25 bg-linear-to-br from-primary/10 via-card to-card p-5 shadow-sm"
		>
			<div className="flex items-center gap-2.5">
				<span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
					<Sparkles className="size-4" aria-hidden="true" />
				</span>
				<h2 className="font-[Syne] text-base font-bold text-foreground">
					{t("home.dashboard.ai.title")}
				</h2>
				<span className="rounded-full border border-border/70 bg-background px-2 py-px text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
					{t("home.dashboard.ai.sample")}
				</span>
			</div>

			<form
				className="mt-3.5 flex flex-col gap-2 sm:flex-row"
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
					className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-4 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
				/>
				<Button
					type="submit"
					disabled={!text.trim() || drafting}
					className="h-11 gap-1.5 rounded-xl px-5 shadow-sm shadow-primary/20"
				>
					{drafting ? (
						<Spinner aria-hidden="true" className="size-3.5" />
					) : (
						<ArrowUp className="size-4" aria-hidden="true" />
					)}
					{drafting
						? t("home.dashboard.ai.drafting")
						: t("home.dashboard.ai.draft")}
				</Button>
			</form>

			{!draft ? (
				<div className="mt-3 flex flex-wrap items-center gap-2">
					<span className="text-xs text-muted-foreground">
						{t("home.dashboard.ai.try")}
					</span>
					{EXAMPLES.map((key) => {
						const example = t(`home.dashboard.ai.examples.${key}`);
						return (
							<button
								key={key}
								type="button"
								onClick={() => setText(example)}
								className="rounded-full border border-border/70 bg-background px-2.5 py-1 text-xs text-foreground/80 transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
							>
								{example}
							</button>
						);
					})}
				</div>
			) : null}

			{error ? (
				<p role="alert" className="mt-2 text-xs text-destructive">
					{t("home.dashboard.ai.error")}
				</p>
			) : null}

			{draft ? (
				<div className="mt-3.5 rounded-xl border border-border/70 bg-background p-4 shadow-sm">
					<p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
						{t("home.dashboard.ai.preview")}
					</p>
					<p className="mt-1 text-sm font-semibold text-foreground">
						{draft.title}
					</p>
					<dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs">
						<div className="flex gap-1">
							<dt className="text-muted-foreground">
								{t("home.dashboard.ai.priority")}
							</dt>
							<dd className="font-medium text-foreground">
								{t(`home.dashboard.priority.${draft.priority}`)}
							</dd>
						</div>
						<div className="flex gap-1">
							<dt className="text-muted-foreground">
								{t("home.dashboard.ai.assignee")}
							</dt>
							<dd className="font-medium text-foreground">{draft.assignee}</dd>
						</div>
						<div className="flex gap-1">
							<dt className="text-muted-foreground">
								{t("home.dashboard.ai.stage")}
							</dt>
							<dd className="font-medium text-foreground">
								{t(`home.dashboard.stages.${draft.stage}.name`)}
							</dd>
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
							className="h-8 max-w-48 rounded-lg border border-border bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
						>
							{projects.map((p) => (
								<option key={p.id} value={p.id}>
									{p.name}
								</option>
							))}
						</select>
						<Button
							size="sm"
							className="h-8 rounded-lg"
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
							className="h-8 rounded-lg"
							onClick={() => setDraft(null)}
						>
							{t("home.dashboard.ai.discard")}
						</Button>
						{create.isError ? (
							<span role="alert" className="text-xs text-destructive">
								{t("home.dashboard.ai.createError")}
							</span>
						) : null}
					</div>
				</div>
			) : null}
		</section>
	);
}
