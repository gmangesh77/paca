import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Summary {
	blocked: number;
	overdue: number;
	review: number;
}

function Chip({
	count,
	label,
	tone,
}: {
	count: number;
	label: string;
	tone: "danger" | "warn" | "info";
}) {
	const active = count > 0;
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur",
				active
					? tone === "danger"
						? "border-red-400/40 bg-red-500/15 text-red-100"
						: tone === "warn"
							? "border-amber-300/40 bg-amber-400/15 text-amber-100"
							: "border-sky-300/40 bg-sky-400/15 text-sky-100"
					: "border-white/15 bg-white/5 text-white/60",
			)}
		>
			<span className="font-mono tabular-nums">{count}</span>
			{label}
		</span>
	);
}

/**
 * Dark "mission control" hero shared by both Home states. It is intentionally
 * taller than its content: the stat tiles below pull up over its bottom edge.
 */
export function HomeHero({
	greeting,
	name,
	today,
	mode,
	summary,
	showSummary,
	loading,
	canCreate,
	onPrimary,
}: {
	greeting: string;
	name: string;
	today: string;
	mode: "empty" | "active";
	summary: Summary;
	/** Admins only: blocked / overdue / review chips for unassigned tickets. */
	showSummary: boolean;
	loading: boolean;
	canCreate: boolean;
	onPrimary: () => void;
}) {
	const { t } = useTranslation("shared");
	return (
		<header className="home-hero relative isolate mx-6 mt-2 overflow-hidden rounded-3xl px-6 py-7 text-white shadow-xl shadow-black/10 sm:px-8">
			<div aria-hidden="true" className="home-orb home-orb-a" />
			<div aria-hidden="true" className="home-orb home-orb-b" />
			<div aria-hidden="true" className="home-grid" />

			<div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
				<div className="min-w-0">
					<span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
						<span className="relative flex size-2">
							<span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70 motion-reduce:animate-none" />
							<span className="relative inline-flex size-2 rounded-full bg-primary" />
						</span>
						{mode === "empty"
							? t("home.hero.eyebrowEmpty")
							: t("home.hero.eyebrowActive")}
						<span aria-hidden="true" className="text-white/40">
							·
						</span>
						{today}
					</span>

					<h1 className="mt-4 font-[Syne] text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl">
						{greeting},<br className="sm:hidden" />{" "}
						<span className="home-gradient-text">{name}</span>
					</h1>

					<div className="mt-3 max-w-xl text-sm text-white/70">
						{mode === "empty" ? (
							<p>{t("home.hero.subtitleEmpty")}</p>
						) : !showSummary ? (
							<p>{t("home.dashboard.header.memberSubtitle")}</p>
						) : loading ? (
							<Skeleton className="h-6 w-72 bg-white/15" />
						) : (
							<div className="flex flex-wrap gap-2">
								<Chip
									count={summary.blocked}
									tone="warn"
									label={t("home.dashboard.header.blockedLabel")}
								/>
								<Chip
									count={summary.overdue}
									tone="danger"
									label={t("home.dashboard.header.overdueLabel")}
								/>
								<Chip
									count={summary.review}
									tone="info"
									label={t("home.dashboard.header.reviewLabel")}
								/>
							</div>
						)}
					</div>
				</div>

				{canCreate ? (
					<Button
						size="lg"
						onClick={onPrimary}
						className="h-11 shrink-0 gap-2 self-start rounded-xl bg-white px-5 text-sm font-semibold text-slate-900 shadow-lg shadow-black/30 transition-transform hover:-translate-y-0.5 hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white/70 lg:self-auto"
					>
						<Plus className="size-4" />
						{mode === "empty"
							? t("home.hero.newProject")
							: t("home.dashboard.header.newTicket")}
					</Button>
				) : null}
			</div>
		</header>
	);
}
