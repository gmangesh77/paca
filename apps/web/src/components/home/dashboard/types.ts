export const STAGES = ["plan", "act", "check", "adapt"] as const;
export type Stage = (typeof STAGES)[number];

export type Priority = "critical" | "high" | "medium" | "low";

export interface DashboardTicket {
	id: string;
	projectId: string;
	/** "PAC-42" */
	key: string;
	title: string;
	stage: Stage;
	statusName: string;
	statusColor?: string | null;
	assignee: { name: string; isAgent: boolean } | null;
	updatedAt: string;
	dueDate: string | null;
	/** Days to the due date: negative = overdue, null = no due date. */
	dueInDays: number | null;
	blocked: boolean;
	/** Story importance from the API; higher = more important. */
	importance: number;
}

export interface StageStat {
	stage: Stage;
	count: number;
	/** Share of all open tickets, 0–100, for the progress bar. */
	percent: number;
	/** Still being fetched; show a placeholder instead of the number. */
	pending?: boolean;
	/** The count could not be loaded; show a placeholder, not a wrong 0. */
	unavailable?: boolean;
}

/** Total finished tickets across projects, or why it isn't known. */
export interface DoneCount {
	count: number;
	pending: boolean;
	failed: boolean;
	/** More projects exist than were counted. */
	partial: boolean;
}

export type StartHereReason = "overdue" | "blocked" | "review" | "stale";

export interface StartHere {
	ticket: DashboardTicket;
	reason: StartHereReason;
}

export interface TicketDraft {
	title: string;
	priority: Priority;
	/** Suggested assignee name; not resolved to a member id (see mock-data). */
	assignee: string;
	stage: Stage;
}

export interface PulseEntry {
	id: string;
	actorName: string;
	isAgent: boolean;
	text: string;
	at: string;
}
