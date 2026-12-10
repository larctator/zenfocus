import { motion, AnimatePresence } from 'motion/react';
import { Brain, Coffee, Settings } from 'lucide-react';
import { formatTime } from '../lib/time';
import { TimerConfig } from '../types';

interface Props {
  timeLeft: number;
  progress: number; // 0..1 remaining fraction
  modeLabel: string;
  icon: TimerConfig['icon'];
}

const IconFor = ({ icon, size }: { icon: TimerConfig['icon']; size: number }) => {
  if (icon === 'brain') return <Brain size={size} />;
  if (icon === 'settings') return <Settings size={size} />;
  return <Coffee size={size} />;
};

/** The circular progress ring with the monospace countdown at its centre (FR-5). */
export default function TimerDial({ timeLeft, progress, modeLabel, icon }: Props) {
  return (
    <div className="relative">
      <svg className="w-80 h-80 md:w-[400px] md:h-[400px] transform -rotate-90">
        <circle cx="50%" cy="50%" r="48%" className="stroke-zinc-100 fill-none stroke-[2]" />
        <motion.circle
          cx="50%"
          cy="50%"
          r="48%"
          className="stroke-red-500 fill-none stroke-[2]"
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: Math.max(0, Math.min(1, progress)) }}
          transition={{ duration: 0.5, ease: 'linear' }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.span
            key={formatTime(timeLeft)}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="text-7xl md:text-8xl font-mono font-bold tracking-tighter tabular-nums"
          >
            {formatTime(timeLeft)}
          </motion.span>
        </AnimatePresence>

        <div className="mt-4 flex items-center gap-2 text-zinc-400 font-medium text-xs uppercase tracking-widest">
          <IconFor icon={icon} size={14} />
          <span>{modeLabel}</span>
        </div>
      </div>
    </div>
  );
}
