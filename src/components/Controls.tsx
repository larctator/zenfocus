import { motion } from 'motion/react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface Props {
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
}

/**
 * Reset + primary Play/Pause (FR-4). The prototype's third "bell" button was a
 * decorative no-op; it is dropped here — an unlabeled control that does nothing
 * fails Article VI and adds clutter against Article V's "shapes, numbers, focus".
 */
export default function Controls({ isRunning, onToggle, onReset }: Props) {
  return (
    <div className="mt-12 flex items-center gap-6">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onReset}
        aria-label="Reset timer"
        className="w-14 h-14 rounded-2xl bg-white border border-zinc-100 shadow-sm flex items-center justify-center text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
      >
        <RotateCcw size={20} />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onToggle}
        aria-label={isRunning ? 'Pause timer' : 'Start timer'}
        className="w-20 h-20 rounded-3xl bg-white border-2 border-zinc-900 shadow-xl flex items-center justify-center text-zinc-900 transition-all cursor-pointer"
      >
        {isRunning ? <Pause size={32} /> : <Play size={32} fill="currentColor" className="ml-1" />}
      </motion.button>
    </div>
  );
}
