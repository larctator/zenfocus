import { motion, AnimatePresence } from 'motion/react';
import { Bell } from 'lucide-react';

interface Props {
  isAlarming: boolean;
  onDismiss: () => void;
}

/**
 * Full-screen completion overlay (FR-8/9). Dismissal is the ONLY action here —
 * the overlay deliberately covers every other control. The looping audio and
 * the Web Notification / tab-title flash are wired in M5.
 */
export default function AlarmOverlay({ isAlarming, onDismiss }: Props) {
  return (
    <AnimatePresence>
      {isAlarming && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="alertdialog"
          aria-label="Focus session complete"
          className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-8 text-center"
        >
          <motion.div
            animate={{ scale: [1, 1.2, 1], rotate: [0, -5, 5, 0] }}
            transition={{ repeat: Infinity, duration: 1 }}
            className="bg-red-500 text-white p-8 rounded-full mb-8 shadow-2xl shadow-red-200"
          >
            <Bell size={64} fill="white" />
          </motion.div>
          <h2 className="text-4xl font-bold mb-4">Focus Session Complete</h2>
          <p className="text-zinc-500 text-lg mb-12">Take a well-deserved breather.</p>
          <button
            onClick={onDismiss}
            className="px-12 py-4 bg-zinc-900 text-white rounded-2xl font-bold text-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            Take a Break
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
