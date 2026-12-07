import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useThemeMode } from "@/hooks/use-theme-mode";

/**
 * Topbar light/dark toggle: shows a sun in light mode and a moon in dark
 * mode; a click switches to the other one.
 */
export function ThemeModeButton() {
	const { t } = useTranslation("appShell");
	const { resolvedMode, set } = useThemeMode();
	const isDark = resolvedMode === "dark";
	const Icon = isDark ? Moon : Sun;
	const label = t("theme.modeTooltip", {
		mode: isDark ? t("theme.dark") : t("theme.light"),
	});

	return (
		<button
			type="button"
			onClick={() => set(isDark ? "light" : "dark")}
			aria-label={label}
			title={label}
			className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
		>
			<Icon className="h-4 w-4" strokeWidth={1.75} />
		</button>
	);
}
