import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Info, X } from 'lucide-react';
import specMarkdown from '../../specs/spec.md?raw';
import { parseFunctionalRequirements } from '../lib/specSummary';
import { TIMER_CONFIGS, TIMER_MODES } from '../types';
import { formatTime } from '../lib/time';

// Derived once at module load — the help content is GENERATED from the spec file
// and the live timer config, so it can never drift from the app (Constitution III).
const specSections = parseFunctionalRequirements(specMarkdown);

/** Replaces the prototype's hand-written "Brain Map" overlay (FR-27). */
export default function HelpPanel() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        aria-label="How ZenFocus works"
        className="fixed bottom-6 right-6 p-2 rounded-full bg-zinc-200 hover:bg-zinc-300 transition-colors cursor-pointer"
      >
        <Info size={20} className="text-zinc-600" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-label="How ZenFocus works"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm p-6"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-2xl shadow-xl p-8 relative"
            >
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close"
                className="absolute top-6 right-6 p-2 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X size={24} className="text-zinc-400" />
              </button>

              <h2 className="text-2xl font-bold mb-6 tracking-tight">How ZenFocus works</h2>

              <section className="mb-8">
                <h3 className="text-zinc-900 font-semibold mb-3">Focus modes</h3>
                <div className="grid grid-cols-2 gap-3">
                  {TIMER_MODES.map((mode) => {
                    const config = TIMER_CONFIGS[mode];
                    return (
                      <div key={mode} className="flex items-baseline justify-between border border-zinc-100 rounded-xl px-4 py-3">
                        <span className="font-semibold text-zinc-800">{config.label}</span>
                        <span className="font-mono text-sm text-zinc-500">
                          {config.duration > 0 ? formatTime(config.duration) : 'Custom'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {specSections.map((section) => (
                <section key={section.title} className="mb-6">
                  <h3 className="text-zinc-900 font-semibold mb-2">{section.title}</h3>
                  <ul className="space-y-1.5 text-zinc-600 leading-relaxed">
                    {section.items.map((item) => (
                      <li key={item.id} className="flex gap-2">
                        <span className="text-zinc-300 font-mono text-xs mt-1 shrink-0">{item.id}</span>
                        <span>{item.text}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              <p className="mt-8 pt-6 border-t border-zinc-100 text-xs text-zinc-400">
                This panel is generated from <code>specs/spec.md</code> — the project's single source
                of truth. It cannot describe behavior the specification doesn't define.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
