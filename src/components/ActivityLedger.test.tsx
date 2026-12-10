import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ActivityLedger from './ActivityLedger';
import { emptyHistory, type SessionLog } from '../types';

// A completed and a failed session, both timestamped "now" so they fall inside
// the ledger's default last-7-days range.
const now = Date.now();
const completed: SessionLog = {
  id: 'c1', mode: 'deep', date: '01-05-2026', startTime: '09:00',
  type: 'Deep Work', durationFormatted: '25:00', status: 'Completed', timestamp: now,
};
const failed: SessionLog = {
  id: 'f1', mode: 'quick', date: '01-05-2026', startTime: '10:00',
  type: 'Quick Rest', durationFormatted: '05:00', status: 'Failed', timestamp: now,
};

describe('ActivityLedger (AC-8: tabs show distinct data)', () => {
  it('shows completed data by default and failed data after switching tabs', async () => {
    const user = userEvent.setup();
    render(
      <ActivityLedger
        history={{ ...emptyHistory(), completedSessions: [completed], failedSessions: [failed] }}
        onImport={() => true}
      />,
    );

    // Default (Completed) tab
    expect(screen.getByText('Deep Work')).toBeInTheDocument();
    expect(screen.queryByText('Quick Rest')).not.toBeInTheDocument();

    // Switch to Failed
    await user.click(screen.getByRole('button', { name: /Failed Sessions/ }));
    expect(screen.getByText('Quick Rest')).toBeInTheDocument();
    expect(screen.queryByText('Deep Work')).not.toBeInTheDocument();
  });

  it('renders an empty state when nothing is in range', () => {
    render(<ActivityLedger history={emptyHistory()} onImport={() => true} />);
    expect(screen.getByText('No sessions recorded in this range.')).toBeInTheDocument();
  });
});
