/**
 * Domain contracts for Notifications in CWID.
 * Prioritizes credit consent events, project record changes, and direct collaboration actions.
 */

export type NotificationCategory =
  | "credit_invitation"
  | "credit_amendment_request"
  | "project_published"
  | "opportunity_response"
  | "system_notice";

export interface NotificationItem {
  readonly id: string;
  readonly category: NotificationCategory;
  readonly title: string;
  readonly detail: string;
  readonly timestampLabel: string;
}
