import { Bot, GitMerge, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";

const FEATURES = [
	{ id: "humanAi", icon: Bot },
	{ id: "cycle", icon: RefreshCw },
	{ id: "openSource", icon: GitMerge },
] as const;

export function FeatureRow() {
	const { t } = useTranslation("shared");
	return (
		<section
			aria-label={t("home.launch.featuresLabel")}
			className="grid gap-4 md:grid-cols-3"
		>
			{FEATURES.map(({ id, icon: Icon }) => (
				<article
					key={id}
					className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
				>
					<div
						aria-hidden="true"
						className="absolute -right-8 -top-8 size-24 rounded-full bg-primary/10 blur-2xl transition-opacity group-hover:opacity-100"
					/>
					<div className="relative flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
						<Icon className="size-5" aria-hidden="true" />
					</div>
					<h3 className="relative mt-4 font-[Syne] text-base font-bold">
						{t(`home.launch.features.${id}.title`)}
					</h3>
					<p className="relative mt-1 text-sm leading-relaxed text-muted-foreground">
						{t(`home.launch.features.${id}.text`)}
					</p>
				</article>
			))}
		</section>
	);
}
