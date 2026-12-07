import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRight,
	Bot,
	ChevronLeft,
	ChevronRight,
	FolderKanban,
	Layers,
	Plus,
	Users,
} from "lucide-react";
import { type ComponentType, type ReactNode, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AssignedTasksList } from "@/components/home/assigned-tasks-list";
import { BoardShowcase } from "@/components/home/board-showcase";
import { AiTicketBar } from "@/components/home/dashboard/ai-ticket-bar";
import { AttentionList } from "@/components/home/dashboard/attention-list";
import { HomeHero } from "@/components/home/dashboard/home-hero";
import { NewTicketDialog } from "@/components/home/dashboard/new-ticket-dialog";
import { PulseFeed } from "@/components/home/dashboard/pulse-feed";
import { SprintHealthCard } from "@/components/home/dashboard/sprint-health-card";
import { StartHereCard } from "@/components/home/dashboard/start-here-card";
import type { Stage } from "@/components/home/dashboard/types";
import { useHomeDashboard } from "@/components/home/dashboard/use-home-dashboard";
import { WorkflowStrip } from "@/components/home/dashboard/workflow-strip";
import { DueSoonCard } from "@/components/home/due-soon-card";
import { FeatureRow } from "@/components/home/feature-row";
import { LegacyPluginsBanner } from "@/components/home/LegacyPluginsBanner";
import {
	OnboardingChecklist,
	type OnboardingStep,
} from "@/components/home/onboarding-checklist";
import { Sparkline, weekDelta } from "@/components/home/sparkline";
import { UpdateBanner } from "@/components/home/UpdateBanner";
import { WaitingTasksList } from "@/components/home/waiting-tasks-list";
import { EntityAvatar } from "@/components/shared/entity-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { usePermissions } from "@/hooks/use-permissions";
import { ApiErrorCode, getApiErrorCode } from "@/lib/api-error";
import { currentUserQueryOptions } from "@/lib/auth-api";
import { formatDate } from "@/lib/format-date";
import { assignedTasksQueryOptions } from "@/lib/interaction-api";
import {
	createProject,
	type Project,
	projectsInfiniteQueryOptions,
	workspaceStatsQueryOptions,
	workspaceTrendQueryOptions,
} from "@/lib/project-api";
import { projectAvatar } from "@/lib/provider-logos";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/home/")({
	loader: async ({ context: { queryClient } }) => {
		await Promise.all([
			queryClient.ensureInfiniteQueryData(projectsInfiniteQueryOptions()),
			queryClient.ensureQueryData(workspaceStatsQueryOptions()),
			queryClient.ensureInfiniteQueryData(assignedTasksQueryOptions()),
		]);
		// Not awaited: the charts are a nice-to-have and shouldn't hold up the
		// page; the cards render without them until the series arrive.
		void queryClient.prefetchQuery(workspaceTrendQueryOptions());
	},
	component: HomePage,
});

// ── Create Project Dialog ─────────────────────────────────────────────────────

/** Mirrors the backend suggestPrefix logic: first letter of each word (up to 4)
 *  or first 4 chars of a single word, uppercased. */
function suggestPrefix(name: string): string {
	const clean = name.replace(/[^a-zA-Z0-9 ]/g, " ").trim();
	const words = clean.split(/\s+/).filter(Boolean);
	if (words.length === 0) return "";
	if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
	return words
		.slice(0, 4)
		.map((w) => w[0])
		.join("")
		.toUpperCase();
}

export function CreateProjectDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { t } = useTranslation("shared");
	const queryClient = useQueryClient();
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [prefix, setPrefix] = useState("");
	const [prefixTouched, setPrefixTouched] = useState(false);
	const [nameError, setNameError] = useState<string | null>(null);
	const [prefixError, setPrefixError] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const reset = () => {
		setName("");
		setDescription("");
		setPrefix("");
		setPrefixTouched(false);
		setNameError(null);
		setPrefixError(null);
		setError(null);
	};

	const mutation = useMutation({
		meta: { success: "created", subject: "project" },
		mutationFn: () => {
			if (!name.trim()) throw new Error("name_required");
			return createProject({
				name: name.trim(),
				description: description.trim() || undefined,
				task_id_prefix: prefixTouched ? prefix.trim() || undefined : undefined,
			});
		},
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ["projects"] });
			onOpenChange(false);
			reset();
		},
		onError: (err: unknown) => {
			setNameError(null);
			setPrefixError(null);
			setError(null);
			if ((err as Error).message === "name_required") {
				setNameError(t("home.createDialog.errors.nameRequired"));
				return;
			}
			const code = getApiErrorCode(err);
			if (code === ApiErrorCode.ProjectNameTaken) {
				setNameError(t("home.createDialog.errors.nameTaken"));
				return;
			}
			if (code === ApiErrorCode.ProjectNameInvalid) {
				setNameError(t("home.createDialog.errors.nameInvalid"));
				return;
			}
			if (code === ApiErrorCode.ProjectPrefixTaken) {
				setPrefixError(t("home.createDialog.errors.prefixTaken"));
				return;
			}
			if (code === ApiErrorCode.ProjectPrefixInvalid) {
				setPrefixError(t("home.createDialog.errors.prefixInvalid"));
				return;
			}
			setError(t("home.createDialog.errors.generic"));
		},
	});

	return (
		<Dialog
			open={open}
			onOpenChange={(o) => {
				onOpenChange(o);
				if (!o) reset();
			}}
		>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 mb-2">
						<FolderKanban className="size-5 text-primary" />
					</div>
					<DialogTitle className="font-[Syne]">
						{t("home.createDialog.title")}
					</DialogTitle>
					<DialogDescription>
						{t("home.createDialog.description")}
					</DialogDescription>
				</DialogHeader>
				<div className="space-y-4">
					<div className="space-y-1.5">
						<Label htmlFor="project-name">
							{t("home.createDialog.nameLabel")}
						</Label>
						<Input
							id="project-name"
							value={name}
							onChange={(e) => {
								const val = e.target.value;
								setName(val);
								setNameError(null);
								if (!prefixTouched) {
									setPrefix(suggestPrefix(val));
									setPrefixError(null);
								}
							}}
							placeholder={t("home.createDialog.namePlaceholder")}
							autoFocus
							className={
								nameError
									? "border-destructive focus-visible:ring-destructive/30"
									: ""
							}
							onKeyDown={(e) => {
								if (e.key === "Enter") mutation.mutate();
							}}
						/>
						{nameError ? (
							<p className="text-xs text-destructive">{nameError}</p>
						) : null}
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="project-prefix">
							{t("home.createDialog.prefixLabel")}{" "}
							<span className="text-muted-foreground font-normal">
								{t("home.createDialog.prefixHint")}
							</span>
						</Label>
						<div className="flex items-center gap-2">
							<Input
								id="project-prefix"
								value={prefix}
								onChange={(e) => {
									setPrefix(
										e.target.value
											.toUpperCase()
											.replace(/[^A-Z0-9]/g, "")
											.slice(0, 10),
									);
									setPrefixTouched(true);
									setPrefixError(null);
								}}
								placeholder={t("home.createDialog.prefixPlaceholder")}
								className={cn(
									"font-[JetBrains_Mono,monospace] uppercase w-32",
									prefixError
										? "border-destructive focus-visible:ring-destructive/30"
										: "",
								)}
								maxLength={10}
							/>
							{prefix ? (
								<span className="text-xs text-muted-foreground">
									{t("home.createDialog.prefixExampleLead")}{" "}
									<span className="font-[JetBrains_Mono,monospace] font-semibold text-foreground">
										{prefix}-1
									</span>
									,{" "}
									<span className="font-[JetBrains_Mono,monospace] font-semibold text-foreground">
										{prefix}-2
									</span>
									…
								</span>
							) : null}
						</div>
						{prefixError ? (
							<p className="text-xs text-destructive">{prefixError}</p>
						) : null}
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="project-description">
							{t("home.createDialog.descriptionLabel")}{" "}
							<span className="text-muted-foreground font-normal">
								{t("home.createDialog.optionalHint")}
							</span>
						</Label>
						<Textarea
							id="project-description"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							placeholder={t("home.createDialog.descriptionPlaceholder")}
							rows={3}
							className="resize-none"
						/>
					</div>
					{error ? (
						<p className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">
							{error}
						</p>
					) : null}
				</div>
				<DialogFooter>
					<DialogClose
						render={
							<Button
								variant="outline"
								size="sm"
								disabled={mutation.isPending}
							/>
						}
					>
						{t("home.createDialog.cancel")}
					</DialogClose>
					<Button
						size="sm"
						disabled={mutation.isPending || !name.trim()}
						onClick={() => mutation.mutate()}
						className="gap-1.5 shadow-sm shadow-primary/20"
					>
						{mutation.isPending ? (
							<Spinner aria-hidden="true" className="size-3.5" />
						) : (
							<Plus className="size-3.5" />
						)}
						{t("home.createDialog.submit")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ── Project Row ───────────────────────────────────────────────────────────────

function ProjectRow({ project }: { project: Project }) {
	const { t } = useTranslation("shared");

	const formattedDate = new Date(project.created_at).toLocaleDateString(
		"en-US",
		{ month: "short", day: "numeric", year: "numeric" },
	);

	return (
		<Link
			to="/projects/$projectId"
			params={{ projectId: project.id }}
			className="group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
		>
			<EntityAvatar
				{...projectAvatar(project)}
				fallback={<FolderKanban className="size-4" />}
				size="default"
				shape="rounded"
				className="font-[Syne]"
			/>
			<div className="min-w-0 flex-1">
				<p className="font-[Syne] text-sm font-bold truncate leading-snug text-foreground">
					{project.name}
				</p>
				<p className="flex gap-1 text-xs text-muted-foreground">
					<span
						className={cn(
							"truncate",
							!project.description && "italic text-muted-foreground/90",
						)}
					>
						{project.description || t("home.projectCard.noDescription")}
					</span>
					<span aria-hidden="true">·</span>
					<span className="shrink-0">{formattedDate}</span>
				</p>
			</div>
			<ArrowRight className="size-3 shrink-0 text-muted-foreground opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-60" />
		</Link>
	);
}

// ── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({
	icon: Icon,
	label,
	value,
	sub,
	iconClass,
	trend,
	increaseIsGood = true,
	to,
}: {
	icon: ComponentType<{ className?: string }>;
	label: string;
	value: string | number;
	sub: ReactNode;
	iconClass: string;
	/** Daily values, oldest first; drawn as a sparkline with a 7-day change. */
	trend?: number[];
	/** Whether a rising trend is good news (projects) or bad (open tasks). */
	increaseIsGood?: boolean;
	/** Makes the whole card a link to the matching list. */
	to?: "/my-work" | "/admin/users" | "/admin/agents";
}) {
	const { t, i18n } = useTranslation("shared");
	const delta = trend ? weekDelta(trend) : null;
	// A flat series (all zeros in a new workspace) carries no information, so
	// neither the line nor a "no change" badge is drawn for it.
	const hasChart =
		trend !== undefined && trend.length > 1 && new Set(trend).size > 1;

	const card = (
		<Card
			className={cn(
				"rounded-2xl border-border/60 bg-card py-0 shadow-xl shadow-black/10",
				to &&
					"transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md hover:shadow-primary/5",
			)}
		>
			<CardContent className="flex items-center gap-4 p-5">
				<div
					className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
				>
					<Icon className="size-4" />
				</div>
				<div className="min-w-0 flex-1">
					<div className="flex items-center gap-2">
						<p className="font-mono text-4xl font-semibold leading-none tracking-tight tabular-nums">
							{value}
						</p>
						{delta !== null && delta !== 0 ? (
							<span
								className={cn(
									"shrink-0 whitespace-nowrap rounded px-1.5 py-px text-[11px] font-medium tabular-nums",
									delta > 0 === increaseIsGood
										? "bg-primary/10 text-primary"
										: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
								)}
							>
								{t("home.stats.delta", {
									value: new Intl.NumberFormat(i18n.language, {
										signDisplay: "always",
									}).format(delta),
								})}
							</span>
						) : null}
					</div>
					<p className="mt-1.5 truncate text-sm font-medium text-foreground/80">
						{label}
					</p>
					<p className="truncate text-xs text-muted-foreground">{sub}</p>
				</div>
				{hasChart ? (
					<Sparkline
						values={trend}
						label={t("home.stats.trendLabel", { label, count: trend.length })}
						className="shrink-0"
					/>
				) : null}
			</CardContent>
		</Card>
	);

	return to ? (
		<Link
			to={to}
			className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
		>
			{card}
		</Link>
	) : (
		card
	);
}

function Dot() {
	return (
		<span aria-hidden="true" className="mx-1.5 text-muted-foreground/60">
			·
		</span>
	);
}

function SectionHeading({
	title,
	subtitle,
}: {
	title: string;
	subtitle: string;
}) {
	return (
		<div className="mb-3">
			<h2 className="font-[Syne] text-base font-bold tracking-tight">
				{title}
			</h2>
			<p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
		</div>
	);
}

/** Projects shown per page in the Projects card. */
const PROJECTS_PAGE_SIZE = 3;

// ── Home Page ─────────────────────────────────────────────────────────────────

function HomePage() {
	const { t } = useTranslation("shared");
	const { data: user } = useQuery(currentUserQueryOptions);
	const {
		data: projectsData,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
	} = useInfiniteQuery(projectsInfiniteQueryOptions());
	const { data: workspaceStats } = useQuery(workspaceStatsQueryOptions());
	const { data: trend } = useQuery(workspaceTrendQueryOptions());
	const { data: assignedData, hasNextPage: hasMoreAssigned } = useInfiniteQuery(
		assignedTasksQueryOptions(),
	);
	const { hasPermission } = usePermissions();
	const [createOpen, setCreateOpen] = useState(false);
	const [ticketOpen, setTicketOpen] = useState(false);
	const [stage, setStage] = useState<Stage | null>(null);
	// Local state on purpose: a refresh starts again at the newest projects.
	const [projectPage, setProjectPage] = useState(0);
	// "Needs your attention" is an admin view: workspace admins and super-admins
	// (the same permissions that open the Administration area).
	const isAdmin =
		hasPermission("users:write") ||
		hasPermission("roles:write") ||
		hasPermission("settings:write");
	const dashboard = useHomeDashboard({ isAdmin });

	const canCreate = hasPermission("projects:create");
	const canManageAgents = hasPermission("agents:write");

	const projects = useMemo(
		() => projectsData?.pages.flatMap((p) => p.items) ?? [],
		[projectsData],
	);
	const newestProjects = useMemo(
		() =>
			[...projects].sort((a, b) => b.created_at.localeCompare(a.created_at)),
		[projects],
	);
	const projectPageCount = Math.max(
		1,
		Math.ceil(newestProjects.length / PROJECTS_PAGE_SIZE),
	);
	const currentProjectPage = Math.min(projectPage, projectPageCount - 1);
	const projectFrom = currentProjectPage * PROJECTS_PAGE_SIZE;
	const visibleProjects = newestProjects.slice(
		projectFrom,
		projectFrom + PROJECTS_PAGE_SIZE,
	);
	const assignedTasks = useMemo(
		() => assignedData?.pages.flatMap((p) => p.items) ?? [],
		[assignedData],
	);
	const projectCount = projectsData?.pages[0]?.total ?? 0;
	const openTaskCount = workspaceStats?.open_task_count ?? 0;
	const teamMemberCount = workspaceStats?.team_member_count ?? 0;
	const aiAgentCount = workspaceStats?.ai_agent_count ?? 0;
	// Only the loaded pages are counted; "50+" says there are more.
	const assignedLabel = hasMoreAssigned
		? `${assignedTasks.length}+`
		: String(assignedTasks.length);

	const greeting = (() => {
		const hour = new Date().getHours();
		if (hour < 12) return t("home.greeting.morning");
		if (hour < 18) return t("home.greeting.afternoon");
		return t("home.greeting.evening");
	})();

	const displayName =
		user?.full_name || user?.username || t("home.greeting.fallbackName");

	const today = formatDate(new Date().toISOString(), {
		weekday: "long",
		month: "short",
		day: "numeric",
	});

	const onboardingSteps: OnboardingStep[] = [
		{
			id: "createProject",
			done: projectCount > 0,
			action: canCreate
				? { kind: "button", onClick: () => setCreateOpen(true) }
				: undefined,
		},
		{
			id: "inviteTeam",
			done: teamMemberCount > 1,
			action: { kind: "link", to: "/admin/users" },
		},
		{
			id: "configureAgent",
			done: aiAgentCount > 0,
			action: canManageAgents
				? { kind: "link", to: "/admin/agents", create: true }
				: undefined,
		},
		{ id: "runSprint", done: false },
	];

	return (
		<div className="flex flex-col">
			<UpdateBanner />
			<LegacyPluginsBanner />
			<HomeHero
				greeting={greeting}
				name={displayName}
				today={today}
				mode={projectCount > 0 ? "active" : "empty"}
				summary={dashboard.summary}
				showSummary={isAdmin}
				loading={dashboard.isLoading}
				canCreate={canCreate}
				onPrimary={() =>
					projectCount > 0 ? setTicketOpen(true) : setCreateOpen(true)
				}
			/>

			<div className="flex flex-col gap-6 p-6">
				{/* Stats row */}
				<div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
					<StatCard
						icon={FolderKanban}
						label={t("home.stats.projects.label")}
						value={projectCount}
						sub={
							projectCount === 0
								? t("home.stats.projects.subEmpty")
								: t("home.stats.projects.subActive", { count: projectCount })
						}
						iconClass="bg-primary/10 text-primary"
						trend={trend?.projects}
					/>
					<StatCard
						icon={Layers}
						label={t("home.stats.openTasks.label")}
						value={openTaskCount}
						sub={
							assignedTasks.length > 0
								? t("home.stats.openTasks.subAssigned", {
										count: assignedTasks.length,
										formatted: assignedLabel,
									})
								: t("home.stats.openTasks.sub")
						}
						iconClass="bg-primary/10 text-primary"
						trend={trend?.open_tasks}
						increaseIsGood={false}
						to="/my-work"
					/>
					<StatCard
						icon={Users}
						label={t("home.stats.teamMembers.label")}
						value={teamMemberCount}
						sub={t("home.stats.teamMembers.sub")}
						iconClass="bg-muted text-muted-foreground"
						trend={trend?.team_members}
						to="/admin/users"
					/>
					<StatCard
						icon={Bot}
						label={t("home.stats.aiAgents.label")}
						value={aiAgentCount}
						sub={
							aiAgentCount > 0 ? (
								t("home.stats.aiAgents.subActive", { count: aiAgentCount })
							) : (
								<>
									{t("home.stats.aiAgents.sub")}
									{canManageAgents ? (
										<>
											<Dot />
											<Link
												to="/admin/agents"
												search={{ create: true }}
												className="font-medium text-primary hover:underline"
											>
												{t("home.stats.aiAgents.setUp")}
											</Link>
										</>
									) : null}
								</>
							)
						}
						iconClass="bg-muted text-muted-foreground"
						to={aiAgentCount > 0 ? "/admin/agents" : undefined}
					/>
				</div>

				{projectCount > 0 ? (
					<>
						<AiTicketBar
							projects={dashboard.projects}
							canCreate={canCreate}
							suggestedAssignee={displayName}
						/>
						{isAdmin ? (
							<WorkflowStrip
								stats={dashboard.stageStats}
								active={stage}
								loading={dashboard.isLoading}
								onToggle={(next) =>
									setStage((cur) => (cur === next ? null : next))
								}
							/>
						) : null}
					</>
				) : null}
				{projectCount > 0 ? (
					<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
						<div className="flex min-w-0 flex-col gap-6">
							{isAdmin ? (
								<AttentionList
									tickets={dashboard.tickets}
									stage={stage}
									loading={dashboard.isLoading}
									error={dashboard.isError}
									onRetry={dashboard.refetch}
									onShowAll={() => setStage(null)}
								/>
							) : null}
							{/* My Tasks — assigned to the current user across every project */}
							<section>
								<SectionHeading
									title={t("home.myTasks.title")}
									subtitle={t("home.myTasks.subtitle")}
								/>
								<AssignedTasksList />
							</section>

							{/* Waiting tasks — least recently active open tasks across
							    every project the viewer can access */}
							<section>
								<SectionHeading
									title={t("home.waitingTasks.title")}
									subtitle={t("home.waitingTasks.description")}
								/>
								<WaitingTasksList />
							</section>
						</div>

						<aside className="flex flex-col gap-6">
							{isAdmin ? (
								<StartHereCard
									startHere={dashboard.startHere}
									loading={dashboard.isLoading}
								/>
							) : null}
							<section className="rounded-2xl border border-border/60 bg-card shadow-sm">
								<header className="flex items-start justify-between gap-2 px-4 pt-4 pb-2">
									<div>
										<h2 className="font-[Syne] text-sm font-bold tracking-tight">
											{t("home.projectsSection.title")}
										</h2>
										<p className="text-xs text-muted-foreground mt-0.5">
											{t("home.projectsSection.countInWorkspace", {
												count: projectCount,
											})}
										</p>
									</div>
									{canCreate ? (
										<Button
											size="sm"
											variant="outline"
											className="h-7 gap-1 border-border/60 px-2 text-xs"
											onClick={() => setCreateOpen(true)}
										>
											<Plus className="size-3" />
											{t("home.projectsSection.newShort")}
										</Button>
									) : null}
								</header>
								<div className="px-2 pb-2">
									{visibleProjects.map((project) => (
										<ProjectRow key={project.id} project={project} />
									))}
								</div>
								{projectCount > PROJECTS_PAGE_SIZE ? (
									<nav
										aria-label={t("home.projectsSection.pagination")}
										className="flex items-center justify-between border-t border-border/50 px-4 py-2.5"
									>
										<span
											className="text-xs text-muted-foreground"
											aria-live="polite"
										>
											{t("home.projectsSection.range", {
												from: projectFrom + 1,
												to: projectFrom + visibleProjects.length,
												total: projectCount,
											})}
										</span>
										<div className="flex items-center gap-1">
											<button
												type="button"
												aria-label={t("home.projectsSection.newer")}
												disabled={currentProjectPage === 0}
												onClick={() => setProjectPage(currentProjectPage - 1)}
												className="flex size-7 items-center justify-center rounded-md border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-40"
											>
												<ChevronLeft className="size-4" aria-hidden="true" />
											</button>
											<button
												type="button"
												aria-label={t("home.projectsSection.older")}
												disabled={
													isFetchingNextPage ||
													(currentProjectPage >= projectPageCount - 1 &&
														!hasNextPage)
												}
												onClick={() => {
													if (
														currentProjectPage >= projectPageCount - 2 &&
														hasNextPage
													) {
														fetchNextPage();
													}
													setProjectPage(currentProjectPage + 1);
												}}
												className="flex size-7 items-center justify-center rounded-md border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-40"
											>
												<ChevronRight className="size-4" aria-hidden="true" />
											</button>
										</div>
									</nav>
								) : null}
							</section>
							<SprintHealthCard projects={dashboard.projects} />
							<PulseFeed
								entries={dashboard.pulse.entries}
								loading={dashboard.pulse.isLoading}
								error={dashboard.pulse.isError}
							/>
							<DueSoonCard />
						</aside>
					</div>
				) : (
					<>
						<div className="grid items-start gap-x-3 gap-y-6 xl:grid-cols-4">
							<div className="xl:col-span-2">
								<OnboardingChecklist steps={onboardingSteps} />
							</div>
							<div className="xl:col-span-2">
								<BoardShowcase />
							</div>
						</div>
						<FeatureRow />
					</>
				)}
			</div>

			<CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
			<NewTicketDialog
				open={ticketOpen}
				onOpenChange={setTicketOpen}
				projects={dashboard.projects}
			/>
		</div>
	);
}
