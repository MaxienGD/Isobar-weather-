import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarRange, Gauge, Snowflake, Sparkles } from 'lucide-react';

export type BottomNavSection = 'now' | 'forecast' | 'atmosphere';

interface BottomNavProps {
  activeSection: BottomNavSection;
  currentTempLabel?: string;
  isDay?: boolean;
  accentHex: string;
  softTintBg: string;
  onSelect: (section: BottomNavSection) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeSection,
  currentTempLabel,
  isDay = true,
  accentHex,
  softTintBg,
  onSelect,
}) => {
  const items: Array<{
    id: BottomNavSection;
    label: string;
    detail?: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'now',
      label: 'Now',
      detail: currentTempLabel,
      renderIcon: (active) =>
        isDay ? (
          <motion.span
            animate={
              active
                ? { rotate: [0, 30, 0], scale: [1, 1.15, 1] }
                : { rotate: 0, scale: 1 }
            }
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex"
          >
            <Snowflake className="w-4 h-4" />
          </motion.span>
        ) : (
          <motion.span
            animate={
              active
                ? { rotate: [0, -14, 8, 0], scale: [1, 1.15, 1] }
                : { rotate: 0, scale: 1 }
            }
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex"
          >
            <Sparkles className="w-4 h-4" />
          </motion.span>
        ),
    },
    {
      id: 'forecast',
      label: 'Forecast',
      detail: '24h · 7d',
      renderIcon: (active) => (
        <motion.span
          animate={active ? { y: [0, -2, 0], scale: [1, 1.12, 1] } : { y: 0, scale: 1 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex"
        >
          <CalendarRange className="w-4 h-4" />
        </motion.span>
      ),
    },
    {
      id: 'atmosphere',
      label: 'Atmosphere',
      detail: 'AQI · UV',
      renderIcon: (active) => (
        <motion.span
          animate={
            active
              ? { rotate: [0, -10, 8, 0], scale: [1, 1.12, 1] }
              : { rotate: 0, scale: 1 }
          }
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex"
        >
          <Gauge className="w-4 h-4" />
        </motion.span>
      ),
    },
  ];

  return (
    <motion.nav
      aria-label="Bottom navigation"
      initial={{ y: 28, opacity: 0, scale: 0.96 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="fixed bottom-3.5 sm:bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-[432px] z-40 rounded-2xl border border-white/65 dark:border-white/15 ring-1 ring-slate-900/10 dark:ring-white/10 bg-white/68 dark:bg-slate-900/66 backdrop-blur-md backdrop-saturate-150 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[0_16px_36px_-10px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)] p-1 will-change-transform overflow-hidden"
    >
      {/* Subtle festive crimson · pine · gold top glass rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-6 h-px bg-gradient-to-r from-rose-500/45 via-emerald-500/50 to-amber-400/45"
      />

      <div className="grid grid-cols-3 divide-x divide-slate-400/25 dark:divide-slate-500/25">
        {items.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 480, damping: 30 }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2 px-2 transition-colors cursor-pointer select-none first:rounded-l-xl last:rounded-r-xl overflow-hidden ${
                isActive
                  ? 'text-slate-950 dark:text-white font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-medium'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                  className="absolute inset-0.5 rounded-xl ring-1 ring-white/45 dark:ring-white/10"
                  style={{ backgroundColor: softTintBg, opacity: 0.78 }}
                />
              )}

              {isActive && (
                <motion.span
                  layoutId="bottom-nav-active-bar"
                  transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                  className="absolute top-0.5 inset-x-5 h-0.5 rounded-full z-10"
                  style={{ backgroundColor: accentHex }}
                />
              )}

              <span
                className="relative z-10 transition-colors"
                style={isActive ? { color: accentHex } : undefined}
              >
                {item.renderIcon(isActive)}
              </span>

              <span className="relative z-10 text-[11px] leading-tight whitespace-nowrap flex items-center gap-1 mt-0.5">
                <span>{item.label}</span>
                {item.detail !== undefined && (
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={item.detail}
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 0.76, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.16 }}
                      className="font-mono text-[10px] tabular-nums"
                    >
                      {item.detail}
                    </motion.span>
                  </AnimatePresence>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.nav>
  );
};
