import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PulseFeed } from "./pulse-feed";
import type { PulseEntry } from "./types";

function entries(n: number): PulseEntry[] {
	return Array.from({ length: n }, (_, i) => ({
		id: `e${i}`,
		actorName: `Actor ${i}`,
		isAgent: i % 2 === 1,
		text: `did thing ${i}`,
		at: new Date().toISOString(),
	}));
}

function renderFeed(n: number) {
	return render(
		<PulseFeed entries={entries(n)} loading={false} error={false} />,
	);
}

describe("PulseFeed pagination", () => {
	it("opens on the newest three entries", () => {
		renderFeed(7);
		expect(screen.getAllByRole("listitem")).toHaveLength(3);
		expect(screen.getByText("Actor 0")).toBeInTheDocument();
		expect(screen.queryByText("Actor 3")).not.toBeInTheDocument();
		expect(screen.getByRole("button", { name: /newer/i })).toBeDisabled();
	});

	it("shows the next three when the arrow is clicked, and back again", () => {
		renderFeed(7);
		fireEvent.click(screen.getByRole("button", { name: /older/i }));
		expect(screen.getByText("Actor 3")).toBeInTheDocument();
		expect(screen.queryByText("Actor 0")).not.toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: /newer/i }));
		expect(screen.getByText("Actor 0")).toBeInTheDocument();
	});

	it("disables the older arrow on the last page", () => {
		renderFeed(7);
		const older = screen.getByRole("button", { name: /older/i });
		fireEvent.click(older);
		fireEvent.click(older);
		expect(screen.getAllByRole("listitem")).toHaveLength(1);
		expect(older).toBeDisabled();
	});

	it("hides the pager when everything fits on one page", () => {
		renderFeed(3);
		expect(
			screen.queryByRole("button", { name: /older/i }),
		).not.toBeInTheDocument();
	});
});
