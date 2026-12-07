import { describe, expect, it } from "vitest";
import { buildDocumentTitle } from "./use-document-title";

describe("buildDocumentTitle", () => {
	it("returns the bare app title with no project and no unread", () => {
		expect(buildDocumentTitle(0, null, "FlowZen")).toBe("FlowZen");
	});

	it("returns the bare app title for a negative count", () => {
		expect(buildDocumentTitle(-1, null, "FlowZen")).toBe("FlowZen");
	});

	it("prefixes the title with the unread count", () => {
		expect(buildDocumentTitle(3, null, "FlowZen")).toBe("(3) FlowZen");
	});

	it("caps the displayed count at 9+, matching the bell badge", () => {
		expect(buildDocumentTitle(10, null, "FlowZen")).toBe("(9+) FlowZen");
	});

	it("does not cap exactly 9", () => {
		expect(buildDocumentTitle(9, null, "FlowZen")).toBe("(9) FlowZen");
	});

	it("inserts the project name before the app title", () => {
		expect(buildDocumentTitle(0, "Acme", "FlowZen")).toBe("Acme · FlowZen");
	});

	it("combines the unread prefix with the project name", () => {
		expect(buildDocumentTitle(3, "Acme", "FlowZen")).toBe("(3) Acme · FlowZen");
	});

	it("ignores an empty-string project name", () => {
		expect(buildDocumentTitle(0, "", "FlowZen")).toBe("FlowZen");
	});
});
