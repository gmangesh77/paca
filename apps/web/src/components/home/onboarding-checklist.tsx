import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type OnboardingStep = {
	id: "createProject" | "inviteTeam" | "configureAgent" | "runSprint";
	done: boolean;
	/** Omitted when the viewer lacks the permission to do this step. */
	action?:
		| { kind: "button"; onClick: () => void }
		| { kind: "link"; to: "/admin/users" | "/admin/agents"; create?: boolean };
};

const RING_RADIUS = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function ProgressRing({
	completed,
	total,
}: {
	completed: number;
	total: number;
}) {
	const offset = RING_CIRCUMFERENCE * (1 - completed / total);
	return (
		<div className="relative size-14 shrink-0">
			<svg
				viewBox="0 0 36 36"
				className="size-14 -rotate-90"
				aria-hidden="true"
			>
				<circle
					cx="18"
					cy="18"
					r={RING_RADIUS}
					fill="none"
					strokeWidth="3"
					className="stroke-muted"
				/>
				<circle
					cx="18"
					cy="18"
					r={RING_RADIUS}
					fill="none"
					strokeWidth="3"
					strokeLinecap="round"
					strokeDasharray={RING_CIRCUMFERENCE}
					strokeDashoffset={offset}
					className="stroke-primary transition-[stroke-dashoffset] duration-500"
				/>
			</svg>
			<span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-semibold tabular-nums">
				{completed}/{total}
			</span>
		</div>
	);
}

/**
 * One onboarding card: progress ring plus the four steps. Only the current
 * step carries a "Start" button, so there is a single obvious next action.
 */
export function OnboardingChecklist({ steps }: { steps: OnboardingStep[] }) {
	const { t } = useTranslation("shared");
	const completed = steps.filter((s) => s.done).length;
	const current = steps.find((s) => !s.done);

	return (
		<Card className="rounded-2xl border-border/60 shadow-sm">
			<CardHeader className="pb-1">
				<div className="flex items-center gap-3">
					<ProgressRing completed={completed} total={steps.length} />
					<div className="min-w-0">
						<CardTitle className="font-[Syne] text-base font-semibold">
							{t("home.gettingStarted.title")}
						</CardTitle>
						<p className="text-xs text-muted-foreground">
							{t("home.gettingStarted.subtitle")}
						</p>
					</div>
				</div>
			</CardHeader>
			<CardContent className="pt-3">
				<ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[2.05rem] before:top-6 before:w-px before:bg-linear-to-b before:from-primary/40 before:to-border/40 before:content-['']">
					{steps.map((step, index) => {
						const isCurrent = step === current;
						let cta: ReactNode = null;
						if (isCurrent && step.action?.kind === "button") {
							const { onClick } = step.action;
							cta = (
								<button
									type="button"
									onClick={onClick}
									className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
								>
									{t("home.gettingStarted.start")}
									<ArrowRight className="size-3" />
								</button>
							);
						} else if (isCurrent && step.action?.kind === "link") {
							const { to, create } = step.action;
							cta = (
								<Link
									to={to}
									search={create ? { create: true } : undefined}
									className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
								>
									{t("home.gettingStarted.start")}
									<ArrowRight className="size-3" />
								</Link>
							);
						}
						return (
							<li
								key={step.id}
								className={cn(
									"relative flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 transition-all",
									isCurrent
										? "border-primary/40 bg-primary/5 shadow-lg shadow-primary/10 ring-4 ring-primary/5"
										: "border-border/60 bg-muted/20",
									!isCurrent && !step.done && "opacity-60",
								)}
							>
								<div
									className={cn(
										"flex size-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-bold tabular-nums",
										step.done
											? "border-primary bg-primary text-primary-foreground"
											: "border-primary/30 bg-card text-primary",
									)}
								>
									{step.done ? <Check className="size-3.5" /> : index + 1}
								</div>
								<div className="min-w-0 flex-1">
									<p
										className={cn(
											"text-sm font-medium",
											step.done && "text-muted-foreground line-through",
										)}
									>
										{t(`home.gettingStarted.steps.${step.id}.title`)}
									</p>
									<p className="mt-0.5 text-xs text-muted-foreground">
										{t(`home.gettingStarted.steps.${step.id}.description`)}
									</p>
								</div>
								{cta}
							</li>
						);
					})}
				</ol>
			</CardContent>
		</Card>
	);
}
