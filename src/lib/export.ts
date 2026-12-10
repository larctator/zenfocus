/**
 * Pure helpers for filtering and serializing the session ledger. No DOM here —
 * the actual file download lives in lib/download.ts. Unit-tested (Constitution VII).
 */
import { HistoryDatabase, SessionLog } from '../types';

/** Sessions whose timestamp falls within [startDate, endDate], newest first. */
export function filterSessionsByRange(
  sessions: SessionLog[],
  startDate: string,
  endDate: string,
): SessionLog[] {
  const start = startDate ? new Date(`${startDate}T00:00:00`).getTime() : 0;
  const end = endDate ? new Date(`${endDate}T23:59:59`).getTime() : Number.POSITIVE_INFINITY;
  return sessions
    .filter((s) => s.timestamp >= start && s.timestamp <= end)
    .sort((a, b) => b.timestamp - a.timestamp);
}

/** Full history as pretty JSON (FR-22). */
export function historyToJSON(history: HistoryDatabase): string {
  return JSON.stringify(history, null, 2);
}

/**
 * Range-filtered sessions as a Markdown table (FR-24). Includes the Duration
 * column for parity with the on-screen ledger (Q5). `generatedAt` is injected so
 * the function stays deterministic and testable.
 */
export function sessionsToMarkdown(
  sessions: SessionLog[],
  startDate: string,
  endDate: string,
  generatedAt: Date,
): string {
  const lines = [
    `# ZenFocus Session Ledger`,
    `Export Period: ${startDate || 'All Time'} to ${endDate || 'All Time'}`,
    `Generated: ${generatedAt.toLocaleString()}`,
    ``,
    `| Date | Start Time | Session Type | Duration | Status |`,
    `| :--- | :--- | :--- | :--- | :--- |`,
    ...sessions.map(
      (s) => `| ${s.date} | ${s.startTime} | ${s.type} | ${s.durationFormatted} | ${s.status} |`,
    ),
  ];
  return lines.join('\n') + '\n';
}
