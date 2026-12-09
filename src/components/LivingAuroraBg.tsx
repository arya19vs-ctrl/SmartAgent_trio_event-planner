import { motion } from 'framer-motion';

export function LivingAuroraBg() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Drifting Indigo / Purple Orb */}
      <motion.div
        animate={{
          x: [0, 60, -30, 0],
          y: [0, 40, -25, 0],
          scale: [1, 1.12, 0.96, 1],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-indigo-500/20 blur-[110px] dark:bg-indigo-600/20"
      />

      {/* Drifting Cyan / Sky Orb */}
      <motion.div
        animate={{
          x: [0, -70, 40, 0],
          y: [0, 50, -30, 0],
          scale: [1, 0.94, 1.1, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -right-24 top-16 h-[380px] w-[380px] rounded-full bg-cyan-500/20 blur-[110px] dark:bg-cyan-500/15"
      />

      {/* Drifting Pink / Amber Accent Orb */}
      <motion.div
        animate={{
          x: [0, 50, -50, 0],
          y: [0, -40, 30, 0],
          scale: [1, 1.08, 0.95, 1],
        }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute bottom-[-120px] left-1/3 h-[360px] w-[420px] rounded-full bg-fuchsia-500/15 blur-[120px] dark:bg-rose-500/15"
      />
    </div>
  );
}
