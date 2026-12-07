import { Link } from "@tanstack/react-router";
import { AlertCircle, Bot, CheckCircle2, Lock, User } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ageInDays } from "./stage";
import type { DashboardTicket, Stage } from "./types";

const INITIAL_ROWS = 8;

function Row({ ticket }: { ticket: DashboardTicket }) {
	const { t } = useTranslation("shared");
	const age = ageInDays(ticket.updatedAt);
	const overdue = ticket.dueInDays !== null && ticket.dueInDays < 0;
	return (
		<li>
			<Link
				to="/$taskKey"
				params={{ taskKey: ticket.key }}
				className="group flex items-center gap-3 px-3 py-2 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
			>
				<span className="w-16 shrink-0 font-mono text-xs text-muted-foreground">
					{ticket.key}
				</span>
				<span className="min-w-0 flex-1 truncate text-sm font-medium">
					{ticket.title}
				</span>
				{ticket.blocked ? (
					<span
						title={t("home.dashboard.attention.blocked")}
						className="inline-flex shrink-0 items-center gap-1 text-xs text-amber-600 dark:text-amber-400"
					>
						<Lock className="size-3" aria-hidden="true" />
						<span className="sr-only sm:not-sr-only">
							{t("home.dashboard.attention.blocked")}
						</span>
					</span>
				) : null}
				{overdue ? (
					<span className="shrink-0 text-xs font-medium text-destructive">
						{t("home.dashboard.attention.overdue")}
					</span>
				) : null}
				<span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-border/70 px-2 py-0.5 text-xs sm:inline-flex">
					<span
						aria-hidden="true"
						className="size-1.5 rounded-full bg-primary"
						style={
							ticket.statusColor
								? { backgroundColor: ticket.statusColor }
								: undefined
						}
					/>
					{ticket.statusName}
				</span>
				<span className="hidden w-28 shrink-0 items-center gap-1 truncate text-xs text-muted-foreground md:inline-flex">
					{ticket.assignee ? (
						<>
							{ticket.assignee.isAgent ? (
								<Bot
									className="size-3 shrink-0 text-primary"
									aria-label={t("home.dashboard.attention.agent")}
								/>
							) : (
								<User className="size-3 shrink-0" aria-hidden="true" />
							)}
							<span className="truncate">{ticket.assignee.name}</span>
						</>
					) : (
						t("home.dashboard.attention.unassigned")
					)}
				</span>
				<span className="w-9 shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground">
					{age === 0
						? t("home.dashboard.attention.today")
						: t("home.dashboard.attention.age", { count: age })}
				</span>
			</Link>
		</li>
	);
}

export function AttentionList({
	tickets,
	stage,
	loading,
	error,
	onRetry,
	onShowAll,
}: {
	tickets: DashboardTicket[];
	stage: Stage | null;
	loading: boolean;
	error: boolean;
	onRetry: () => void;
	onShowAll: () => void;
}) {
	const { t } = useTranslation("shared");
	const [expanded, setExpanded] = useState(false);
	const visible = stage ? tickets.filter((x) => x.stage === stage) : tickets;
	const shown = expanded ? visible : visible.slice(0, INITIAL_ROWS);
	const truncated = visible.length > shown.length;
	const stageName = stage ? t(`home.dashboard.stages.${stage}.name`) : "";

	return (
		<section
			aria-labelledby="attention-title"
			className="rounded-2xl border border-border/60 bg-card shadow-sm"
		>
			<header className="flex items-center justify-between gap-2 border-b border-border/50 px-4 py-3">
				<div>
					<h2
						id="attention-title"
						className="font-[Syne] text-base font-bold tracking-tight"
					>
						{t("home.dashboard.attention.title")}
						{stage ? (
							<span className="ml-2 text-sm font-medium text-primary">
								· {stageName}
							</span>
						) : null}
					</h2>
					<p className="text-xs text-muted-foreground">
						{t("home.dashboard.attention.subtitle")}
					</p>
				</div>
				{stage || truncated ? (
					<Button
						variant="outline"
						size="sm"
						className="h-7 px-2 text-xs"
						onClick={() => {
							setExpanded(true);
							onShowAll();
						}}
					>
						{t("home.dashboard.attention.showAll")}
					</Button>
				) : null}
			</header>

			{loading ? (
				<div className="divide-y divide-border/50" aria-busy="true">
					{[0, 1, 2, 3].map((i) => (
						<div key={i} className="flex items-center gap-3 px-3 py-2.5">
							<Skeleton className="h-3.5 w-14" />
							<Skeleton className="h-3.5 flex-1" />
							<Skeleton className="h-3.5 w-16" />
						</div>
					))}
				</div>
			) : error ? (
				<div
					role="alert"
					className="flex flex-col items-center gap-2 px-4 py-8 text-center"
				>
					<AlertCircle className="size-5 text-destructive" aria-hidden="true" />
					<p className="text-sm">{t("home.dashboard.attention.error")}</p>
					<Button size="sm" variant="outline" onClick={onRetry}>
						{t("home.dashboard.attention.retry")}
					</Button>
				</div>
			) : visible.length === 0 ? (
				<div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
					<CheckCircle2 className="size-5 text-primary" aria-hidden="true" />
					<p className="text-sm font-medium">
						{stage
							? stage === "adapt"
								? t("home.dashboard.attention.emptyAdapt")
								: t("home.dashboard.attention.emptyStage", { stage: stageName })
							: t("home.dashboard.attention.empty")}
					</p>
				</div>
			) : (
				<ul className={cn("divide-y divide-border/50")}>
					{shown.map((ticket) => (
						<Row key={ticket.id} ticket={ticket} />
					))}
				</ul>
			)}
		</section>
	);
}
