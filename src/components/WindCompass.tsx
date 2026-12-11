import React from 'react';
import { motion } from 'motion/react';
import { UnitSystem } from '../types/weather';
import { degreesToCompass, formatWindSpeed } from '../utils/weatherCodes';

interface WindCompassProps {
  speedKmh: number;
  gustsKmh: number;
  directionDeg: number;
  unit: UnitSystem;
}

export const WindCompass: React.FC<WindCompassProps> = ({
  speedKmh,
  gustsKmh,
  directionDeg,
  unit,
}) => {
  const sustained = formatWindSpeed(speedKmh, unit);
  const gusts = formatWindSpeed(gustsKmh, unit);
  const cardinal = degreesToCompass(directionDeg);

  // Wind direction in meteorology is the direction FROM which wind blows
  const normalized = ((directionDeg % 360) + 360) % 360;

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-2.5 min-w-0">
        <div>
          <div className="flex items-baseline">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {sustained.value}
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 ml-1.5">
              {sustained.unitLabel}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            From {cardinal} ({Math.round(normalized)}°)
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          Gusts up to {gusts.value} {gusts.unitLabel}
        </div>
      </div>

      {/* Vector Compass Instrument */}
      <svg
        width="84"
        height="84"
        viewBox="0 0 84 84"
        className="shrink-0"
        aria-label={`Wind compass pointing ${cardinal} at ${Math.round(normalized)} degrees`}
      >
        <circle
          cx="42"
          cy="42"
          r="36"
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-700"
          strokeWidth="1.25"
        />
        <circle
          cx="42"
          cy="42"
          r="28"
          fill="none"
          className="stroke-slate-100 dark:stroke-slate-800"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        {/* Cardinal ticks */}
        {[0, 90, 180, 270].map((deg) => (
          <line
            key={deg}
            x1="42"
            y1="6"
            x2="42"
            y2="10"
            className="stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="1.25"
            transform={`rotate(${deg} 42 42)`}
          />
        ))}
        {/* Cardinal letters */}
        <text x="42" y="18" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8px] font-mono font-semibold">
          N
        </text>
        <text x="67" y="45" textAnchor="middle" className="fill-slate-400 dark:fill-slate-500 text-[8px] font-mono">
          E
        </text>
        <text x="42" y="72" textAnchor="middle" className="fill-slate-400 dark:fill-slate-500 text-[8px] font-mono">
          S
        </text>
        <text x="17" y="45" textAnchor="middle" className="fill-slate-400 dark:fill-slate-500 text-[8px] font-mono">
          W
        </text>

        {/* Rotating needle with live breeze flutter */}
        <motion.g
          animate={{
            rotate: [normalized - 2.5, normalized + 2.5, normalized - 1.5, normalized],
          }}
          transition={{
            duration: 4.2,
            repeat: Infinity,
            repeatType: 'mirror',
            ease: 'easeInOut',
          }}
          style={{ transformOrigin: '42px 42px' }}
        >
          <line x1="42" y1="42" x2="42" y2="14" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth="2" strokeLinecap="round" />
          <polygon points="42,11 38.5,19 45.5,19" className="fill-sky-600 dark:fill-sky-400" />
          <line x1="42" y1="42" x2="42" y2="62" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" strokeLinecap="round" />
        </motion.g>
        <circle cx="42" cy="42" r="3" className="fill-slate-900 dark:fill-slate-100" />
      </svg>
    </div>
  );
};
