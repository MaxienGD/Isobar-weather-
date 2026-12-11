import React from 'react';
import { motion } from 'motion/react';
import { Bookmark, CalendarRange, SunMedium } from 'lucide-react';

export type BottomNavSection = 'now' | 'forecast' | 'stations';

interface BottomNavProps {
  activeSection: BottomNavSection;
  stationCount: number;
  accentHex: string;
  softTintBg: string;
  onSelect: (section: BottomNavSection) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeSection,
  stationCount,
  accentHex,
  softTintBg,
  onSelect,
}) => {
  const items: Array<{
    id: BottomNavSection;
    label: string;
    icon: React.ReactNode;
    meta?: string;
  }> = [
    {
      id: 'now',
      label: 'Now',
      icon: <SunMedium className="w-4 h-4" />,
    },
    {
      id: 'forecast',
      label: 'Forecast',
      icon: <CalendarRange className="w-4 h-4" />,
    },
    {
      id: 'stations',
      label: 'Stations',
      icon: <Bookmark className="w-4 h-4" />,
      meta: `${stationCount}`,
    },
  ];

  return (
    <motion.nav
      aria-label="Bottom navigation"
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 340, damping: 28 }}
      className="fixed bottom-0 inset-x-0 sm:bottom-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[440px] z-40 bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border-t sm:border border-slate-200 dark:border-slate-800 sm:rounded-2xl shadow-lg overflow-hidden"
    >
      <div className="grid grid-cols-3 divide-x divide-slate-200/80 dark:divide-slate-800/80">
        {items.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              whileTap={{ scale: 0.94 }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 px-2 transition-colors cursor-pointer select-none ${
                isActive
                  ? 'text-slate-900 dark:text-slate-50 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
              }`}
              style={isActive ? { backgroundColor: softTintBg } : undefined}
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-active-bar"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute top-0 inset-x-4 h-0.5 rounded-full"
                  style={{ backgroundColor: accentHex }}
                />
              )}

              <span
                className="transition-colors"
                style={isActive ? { color: accentHex } : undefined}
              >
                {item.icon}
              </span>

              <span className="text-[11px] leading-none whitespace-nowrap flex items-center gap-1">
                <span>{item.label}</span>
                {item.meta !== undefined && (
                  <span className="font-mono tabular-nums opacity-70">{item.meta}</span>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.nav>
  );
};
