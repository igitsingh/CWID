/**
 * Domain contracts for Messaging in CWID.
 * Structured around project inquiries, credit coordination, and opportunity discussions.
 */

export type ThreadContextKind = "project" | "credit_review" | "opportunity" | "direct";

export interface MessageThreadSummary {
  readonly id: string;
  readonly subject: string;
  readonly contextKind: ThreadContextKind;
  readonly participantNames: readonly string[];
  readonly lastUpdatedLabel: string;
}
