import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import { TIMER_CONFIGS } from './types';
import { useSessionLog } from './hooks/useSessionLog';
import { useTimer } from './hooks/useTimer';
import { zenAlarm } from './lib/alarm';
import { notifyComplete, stopTitleFlash } from './lib/notify';
import TimerDial from './components/TimerDial';
import Controls from './components/Controls';
import ModeSelector from './components/ModeSelector';
import ActivityLedger from './components/ActivityLedger';
import AlarmOverlay from './components/AlarmOverlay';
import HelpPanel from './components/HelpPanel';

/**
 * Composition + layout only. All state lives in the hooks (useSessionLog,
 * useTimer); every subsection is a focused component. Compare to the prototype's
 * ~730-line single file — this is the payoff of the M2–M4 decomposition.
 */
export default function App() {
  const sessionLog = useSessionLog();
  const timer = useTimer(sessionLog);

  const today = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const config = TIMER_CONFIGS[timer.mode];

  // Multi-channel completion (FR-8/10): sound + notification + title flash while
  // alarming; all stop the moment it is dismissed. Kept out of the hooks so the
  // logic tests stay free of audio/DOM side effects.
  useEffect(() => {
    if (timer.isAlarming) {
      zenAlarm.start();
      notifyComplete('Focus session complete — take a well-deserved break.');
    } else {
      zenAlarm.stop();
      stopTitleFlash();
    }
  }, [timer.isAlarming]);

  const handleResetStats = () => {
    // Native confirm satisfies FR-18 (destructive action needs confirmation);
    // M5/T-503 may upgrade this to a styled in-app dialog.
    if (window.confirm('Reset all timer stats and clear your session history? This cannot be undone.')) {
      sessionLog.resetAll();
    }
  };

  return (
    <div className="min-h-screen bg-white text-zinc-900 font-sans flex flex-col relative overflow-x-hidden">
      <header className="w-full max-w-7xl mx-auto px-8 py-6 flex justify-end items-center z-20">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleResetStats}
          className="flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-red-500 transition-colors cursor-pointer group"
        >
          <Trash2 size={14} className="group-hover:stroke-red-500" />
          Reset Timer Stats
        </motion.button>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-16 lg:gap-32 p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col items-center">
          <TimerDial
            timeLeft={timer.timeLeft}
            progress={timer.progress}
            modeLabel={config.label}
            icon={config.icon}
          />
          <Controls isRunning={timer.isRunning} onToggle={timer.toggle} onReset={timer.reset} />
        </div>

        <div className="max-w-md w-full">
          <div className="mb-8">
            <h1 className="text-4xl font-bold tracking-tight mb-2">Today is {today}. Stay focused.</h1>
            <p className="text-zinc-500 leading-relaxed font-medium">
              Manage and track your timed working sessions.
            </p>
          </div>

          <ModeSelector
            selectedMode={timer.mode}
            tallies={sessionLog.tallies}
            customMinutes={timer.customMinutes}
            customSeconds={timer.customSeconds}
            onChangeMode={timer.changeMode}
            onSetCustom={timer.setCustom}
          />
        </div>
      </main>

      <ActivityLedger history={sessionLog.history} onImport={sessionLog.importHistory} />

      <footer className="p-8 max-w-7xl mx-auto w-full text-zinc-300 text-sm font-medium">
        © 2026 ZenFocus
      </footer>

      <AlarmOverlay isAlarming={timer.isAlarming} onDismiss={timer.dismissAlarm} />
      <HelpPanel />
    </div>
  );
}
