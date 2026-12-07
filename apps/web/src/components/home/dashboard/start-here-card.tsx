import { Link } from "@tanstack/react-router";
import { ArrowRight, Flame } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import type { StartHere } from "./types";

export function StartHereCard({
	startHere,
	loading,
}: {
	startHere: StartHere | null;
	loading: boolean;
}) {
	const { t } = useTranslation("shared");
	return (
		<section
			aria-labelledby="start-here-title"
			className="rounded-xl border border-primary/30 bg-primary/5 p-4"
		>
			<div className="flex items-center gap-2">
				<Flame className="size-4 text-primary" aria-hidden="true" />
				<h2 id="start-here-title" className="font-[Syne] text-sm font-bold">
					{t("home.dashboard.startHere.title")}
				</h2>
			</div>
			{loading ? (
				<div className="mt-3 space-y-2" aria-busy="true">
					<Skeleton className="h-4 w-3/4" />
					<Skeleton className="h-3 w-1/2" />
				</div>
			) : startHere ? (
				<>
					<p className="mt-2 font-mono text-xs text-muted-foreground">
						{startHere.ticket.key}
					</p>
					<p className="text-sm font-semibold leading-snug">
						{startHere.ticket.title}
					</p>
					<p className="mt-1 text-xs text-muted-foreground">
						{t(`home.dashboard.startHere.reasons.${startHere.reason}`)}
					</p>
					<Link
						to="/$taskKey"
						params={{ taskKey: startHere.ticket.key }}
						className="mt-3 inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
					>
						{t("home.dashboard.startHere.open")}
						<ArrowRight className="size-3" aria-hidden="true" />
					</Link>
				</>
			) : (
				<p className="mt-2 text-sm text-muted-foreground">
					{t("home.dashboard.startHere.empty")}
				</p>
			)}
		</section>
	);
}
