import { useRef, useState, type ChangeEvent } from 'react';
import { FileText, Download, Upload } from 'lucide-react';
import { HistoryDatabase } from '../types';
import { filterSessionsByRange, historyToJSON, sessionsToMarkdown } from '../lib/export';
import { downloadTextFile } from '../lib/download';

interface Props {
  history: HistoryDatabase;
  onImport: (text: string) => boolean;
}

const sevenDaysAgo = () => {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().split('T')[0];
};
const todayISO = () => new Date().toISOString().split('T')[0];

/** Completed/Failed ledger with date filtering, JSON export/import, and Markdown export. */
export default function ActivityLedger({ history, onImport }: Props) {
  const [startDate, setStartDate] = useState(sevenDaysAgo);
  const [endDate, setEndDate] = useState(todayISO);
  const [activeTab, setActiveTab] = useState<'Completed' | 'Failed'>('Completed');
  const fileInput = useRef<HTMLInputElement>(null);

  const completed = filterSessionsByRange(history.completedSessions, startDate, endDate);
  const failed = filterSessionsByRange(history.failedSessions, startDate, endDate);
  const rows = activeTab === 'Completed' ? completed : failed;

  const handleExportJSON = () =>
    downloadTextFile('pomodoro_sessions.json', historyToJSON(history), 'application/json');

  const handleExportMarkdown = () => {
    const all = filterSessionsByRange(
      [...history.completedSessions, ...history.failedSessions],
      startDate,
      endDate,
    );
    downloadTextFile(
      `zenfocus_ledger_${startDate || 'all'}_to_${endDate || 'all'}.md`,
      sessionsToMarkdown(all, startDate, endDate, new Date()),
      'text/markdown',
    );
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const ok = onImport(String(event.target?.result ?? ''));
      if (!ok) alert('Invalid session database file format.');
    };
    reader.readAsText(file);
    e.target.value = ''; // allow re-importing the same file
  };

  return (
    <section className="w-full max-w-7xl mx-auto px-8 mb-24 mt-12 border-t border-zinc-100 pt-16">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
            <FileText size={22} className="text-zinc-600" />
            Activity Ledger
          </h2>
          <p className="text-zinc-500 text-sm mt-1">
            Synchronized log of your completed and failed focus sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportJSON}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-200 rounded-xl text-xs font-semibold hover:bg-zinc-50 transition-colors cursor-pointer text-zinc-600"
          >
            <Download size={14} />
            Download database (.JSON)
          </button>
          <button
            onClick={() => fileInput.current?.click()}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-200 rounded-xl text-xs font-semibold hover:bg-zinc-50 hover:text-zinc-900 transition-colors cursor-pointer text-zinc-600"
          >
            <Upload size={14} />
            Import database (.JSON)
          </button>
          <input ref={fileInput} type="file" accept=".json" onChange={handleImport} className="hidden" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8 bg-zinc-50/50 p-6 rounded-2xl border border-zinc-100">
        <label className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Start Date</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl font-mono text-sm focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">End Date</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl font-mono text-sm focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>
        <div className="flex items-end">
          <button
            onClick={handleExportMarkdown}
            className="w-full py-2.5 px-4 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:bg-zinc-800 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <FileText size={16} />
            Export Range to Markdown (.MD)
          </button>
        </div>
      </div>

      <div className="border border-zinc-100 rounded-2xl overflow-hidden shadow-sm bg-white">
        <div className="flex border-b border-zinc-100 bg-zinc-50/50">
          {(['Completed', 'Failed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-4 px-6 text-sm font-semibold transition-colors flex items-center justify-center gap-2 border-b-2 ${
                activeTab === tab
                  ? 'border-zinc-900 text-zinc-900 bg-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-600'
              }`}
            >
              {tab} Sessions ({(tab === 'Completed' ? completed : failed).length})
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/30">
                {['Date', 'Start Time (24h)', 'Session Type', 'Duration', 'Status'].map((h) => (
                  <th key={h} className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-zinc-400">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 px-6 text-center text-zinc-400 font-medium">
                    No sessions recorded in this range.
                  </td>
                </tr>
              ) : (
                rows.map((session) => (
                  <tr key={session.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="py-4 px-6 font-mono text-sm text-zinc-600">{session.date}</td>
                    <td className="py-4 px-6 font-mono text-sm text-zinc-600">{session.startTime}</td>
                    <td className="py-4 px-6 text-zinc-900 font-semibold">{session.type}</td>
                    <td className="py-4 px-6 font-mono text-sm text-zinc-500">{session.durationFormatted}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          session.status === 'Completed'
                            ? 'bg-zinc-100 text-zinc-800'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {session.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
