import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import "@/i18n";
import { buildStageStats } from "./stage";
import type { Stage } from "./types";
import { WorkflowStrip } from "./workflow-strip";

function Harness() {
	const [active, setActive] = useState<Stage | null>(null);
	return (
		<>
			<span data-testid="filter">{active ?? "none"}</span>
			<WorkflowStrip
				stats={buildStageStats([], {
					count: 0,
					pending: false,
					failed: false,
					partial: false,
				})}
				active={active}
				loading={false}
				onToggle={(s) => setActive((cur) => (cur === s ? null : s))}
			/>
		</>
	);
}

describe("WorkflowStrip", () => {
	it("filters on click and clears on a second click", () => {
		render(<Harness />);
		const act = screen.getByRole("button", { name: /In progress/ });
		expect(act).toHaveAttribute("aria-pressed", "false");

		fireEvent.click(act);
		expect(screen.getByTestId("filter")).toHaveTextContent("act");
		expect(act).toHaveAttribute("aria-pressed", "true");

		fireEvent.click(act);
		expect(screen.getByTestId("filter")).toHaveTextContent("none");
		expect(act).toHaveAttribute("aria-pressed", "false");
	});

	it("switches the filter when another stage is clicked", () => {
		render(<Harness />);
		fireEvent.click(screen.getByRole("button", { name: /Backlog/ }));
		fireEvent.click(screen.getByRole("button", { name: /In review/ }));
		expect(screen.getByTestId("filter")).toHaveTextContent("check");
	});
});
