import {
	AlertCircle,
	Bot,
	ChevronLeft,
	ChevronRight,
	User,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { ageInDays } from "./stage";
import type { PulseEntry } from "./types";

/** Entries per page; the feed always opens on the newest page. */
export const PULSE_PAGE_SIZE = 3;

export function PulseFeed({
	entries,
	loading,
	error,
}: {
	entries: PulseEntry[];
	loading: boolean;
	error: boolean;
}) {
	const { t } = useTranslation("shared");
	// Local state on purpose: a page refresh starts again at the newest entries.
	const [page, setPage] = useState(0);
	const pageCount = Math.max(1, Math.ceil(entries.length / PULSE_PAGE_SIZE));
	const current = Math.min(page, pageCount - 1);
	const from = current * PULSE_PAGE_SIZE;
	const visible = entries.slice(from, from + PULSE_PAGE_SIZE);
	return (
		<section
			aria-labelledby="pulse-title"
			className="rounded-2xl border border-border/60 bg-card shadow-sm p-4"
		>
			<h2 id="pulse-title" className="font-[Syne] text-sm font-bold">
				{t("home.dashboard.pulse.title")}
			</h2>
			{loading ? (
				<div className="mt-3 space-y-2.5" aria-busy="true">
					{[0, 1, 2].map((i) => (
						<Skeleton key={i} className="h-4 w-full" />
					))}
				</div>
			) : error ? (
				<p
					role="alert"
					className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"
				>
					<AlertCircle
						className="size-3.5 text-destructive"
						aria-hidden="true"
					/>
					{t("home.dashboard.pulse.error")}
				</p>
			) : entries.length === 0 ? (
				<p className="mt-3 text-sm text-muted-foreground">
					{t("home.dashboard.pulse.empty")}
				</p>
			) : (
				<>
					<ul className="mt-3 space-y-2.5">
						{visible.map((e) => {
							const age = ageInDays(e.at);
							return (
								<li key={e.id} className="flex items-start gap-2 text-xs">
									<span
										className={
											e.isAgent
												? "mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"
												: "mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
										}
									>
										{e.isAgent ? (
											<Bot className="size-3" aria-hidden="true" />
										) : (
											<User className="size-3" aria-hidden="true" />
										)}
									</span>
									<p className="min-w-0 flex-1 leading-snug">
										<span className="font-medium">{e.actorName}</span>{" "}
										<span className="rounded bg-muted px-1 py-px text-[10px] text-muted-foreground">
											{e.isAgent
												? t("home.dashboard.pulse.agent")
												: t("home.dashboard.pulse.person")}
										</span>{" "}
										<span className="text-muted-foreground">{e.text}</span>
									</p>
									<span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
										{age === 0
											? t("home.dashboard.attention.today")
											: t("home.dashboard.attention.age", { count: age })}
									</span>
								</li>
							);
						})}
					</ul>
					{entries.length > PULSE_PAGE_SIZE ? (
						<nav
							aria-label={t("home.dashboard.pulse.pagination")}
							className="mt-3 flex items-center justify-between border-t border-border/50 pt-2.5"
						>
							<span
								className="text-xs text-muted-foreground"
								aria-live="polite"
							>
								{t("home.dashboard.pulse.range", {
									from: from + 1,
									to: from + visible.length,
									total: entries.length,
								})}
							</span>
							<div className="flex items-center gap-1">
								<button
									type="button"
									aria-label={t("home.dashboard.pulse.newer")}
									disabled={current === 0}
									onClick={() => setPage(current - 1)}
									className="flex size-7 items-center justify-center rounded-md border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-40"
								>
									<ChevronLeft className="size-4" aria-hidden="true" />
								</button>
								<button
									type="button"
									aria-label={t("home.dashboard.pulse.older")}
									disabled={current >= pageCount - 1}
									onClick={() => setPage(current + 1)}
									className="flex size-7 items-center justify-center rounded-md border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-40"
								>
									<ChevronRight className="size-4" aria-hidden="true" />
								</button>
							</div>
						</nav>
					) : null}
				</>
			)}
		</section>
	);
}
