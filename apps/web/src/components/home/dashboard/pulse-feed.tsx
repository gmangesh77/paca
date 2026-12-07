import { AlertCircle, Bot, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { ageInDays } from "./stage";
import type { PulseEntry } from "./types";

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
				<ul className="mt-3 space-y-2.5">
					{entries.map((e) => {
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
			)}
		</section>
	);
}
