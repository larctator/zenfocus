import { motion } from 'motion/react';
import { Brain, Coffee, Settings, Check } from 'lucide-react';
import { TimerMode, TimerConfig, TIMER_CONFIGS } from '../types';

interface Props {
  selectedMode: TimerMode;
  tallies: Record<TimerMode, number>;
  customMinutes: number;
  customSeconds: number;
  onChangeMode: (mode: TimerMode) => void;
  onSetCustom: (minutes: number, seconds: number) => void;
}

const glyph = (icon: TimerConfig['icon'], size: number) => {
  if (icon === 'brain') return <Brain size={size} />;
  if (icon === 'settings') return <Settings size={size} />;
  return <Coffee size={size} />;
};

/** The four mode cards with derived completion badges + custom inputs (FR-1..3, FR-15). */
export default function ModeSelector({
  selectedMode,
  tallies,
  customMinutes,
  customSeconds,
  onChangeMode,
  onSetCustom,
}: Props) {
  return (
    <div className="space-y-4">
      {(Object.entries(TIMER_CONFIGS) as [TimerMode, TimerConfig][]).map(([mode, config]) => {
        const isSelected = selectedMode === mode;
        return (
          <motion.button
            key={mode}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => onChangeMode(mode)}
            aria-pressed={isSelected}
            className={`w-full p-6 min-h-24 rounded-2xl border text-left flex items-center gap-5 transition-all cursor-pointer ${
              isSelected
                ? 'bg-red-50 border-red-500 ring-1 ring-red-500'
                : 'bg-white border-zinc-100 hover:border-zinc-200'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                isSelected ? 'bg-white text-red-500 border border-red-100 shadow-sm' : 'bg-blue-50/50 text-blue-500'
              }`}
            >
              {glyph(config.icon, 24)}
            </div>

            <div className="flex-1">
              <div className="font-bold text-lg leading-tight flex items-center gap-3">
                {config.label}
                {tallies[mode] > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-500 text-[10px] uppercase font-black tracking-tighter">
                    {tallies[mode]}
                  </span>
                )}
              </div>

              {isSelected && mode === 'custom' ? (
                <div className="flex items-center gap-2 mt-1" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="number"
                    aria-label="Custom minutes"
                    value={customMinutes}
                    onChange={(e) => onSetCustom(parseInt(e.target.value) || 0, customSeconds)}
                    className="w-12 h-8 bg-white border border-red-200 rounded text-center font-mono text-sm focus:outline-none focus:ring-1 focus:ring-red-500"
                  />
                  <span className="text-zinc-400 font-mono text-sm">:</span>
                  <input
                    type="number"
                    aria-label="Custom seconds"
                    value={customSeconds}
                    onChange={(e) => onSetCustom(customMinutes, parseInt(e.target.value) || 0)}
                    className="w-12 h-8 bg-white border border-red-200 rounded text-center font-mono text-sm focus:outline-none focus:ring-1 focus:ring-red-500"
                  />
                </div>
              ) : (
                <div className="text-zinc-400 text-sm">{config.description}</div>
              )}
            </div>

            {isSelected && (
              <div className="w-6 h-6 rounded-full border border-zinc-900 flex items-center justify-center">
                <Check size={14} className="text-zinc-900" />
              </div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
