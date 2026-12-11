import React from 'react';
import { motion } from 'motion/react';
import { formatDaylightDuration, formatHourLabel } from '../utils/weatherCodes';

interface SolarArcProps {
  sunriseIso: string;
  sunsetIso: string;
  currentLocalIso: string;
  daylightSeconds: number;
}

export const SolarArc: React.FC<SolarArcProps> = ({
  sunriseIso,
  sunsetIso,
  currentLocalIso,
  daylightSeconds,
}) => {
  const parseMinutes = (iso: string): number => {
    const t = iso.split('T')[1];
    if (!t) return 0;
    const [h, m] = t.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  const sunriseMin = parseMinutes(sunriseIso);
  const sunsetMin = parseMinutes(sunsetIso);
  const currentMin = parseMinutes(currentLocalIso);

  const daySpan = Math.max(1, sunsetMin - sunriseMin);
  const rawProgress = (currentMin - sunriseMin) / daySpan;
  const clamped = Math.max(0, Math.min(1, rawProgress));
  const isDaylight = currentMin >= sunriseMin && currentMin <= sunsetMin;

  // Semi-ellipse arc from (16, 62) to (184, 62) with peak at (100, 14)
  const cx = 100;
  const cy = 62;
  const rx = 82;
  const ry = 46;
  const theta = Math.PI * (1 - clamped); // pi -> 0
  const sunX = cx + rx * Math.cos(theta);
  const sunY = cy - ry * Math.sin(theta);

  return (
    <div className="space-y-3">
      <svg viewBox="0 0 200 76" className="w-full h-20 overflow-visible" aria-label="Solar elevation trajectory">
        {/* Horizon line */}
        <line
          x1="8"
          y1={cy}
          x2="192"
          y2={cy}
          className="stroke-slate-200 dark:stroke-slate-700"
          strokeWidth="1"
        />

        {/* Full daylight arc */}
        <path
          d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-800"
          strokeWidth="1.75"
          strokeDasharray="3 3"
        />

        {/* Elapsed daylight arc */}
        {isDaylight && clamped > 0.01 && (
          <motion.path
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            d={`M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`}
            fill="none"
            className="stroke-amber-500 dark:stroke-amber-400"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}

        {/* Sunrise & Sunset nodes */}
        <circle cx={cx - rx} cy={cy} r="3" className="fill-amber-500/80" />
        <circle cx={cx + rx} cy={cy} r="3" className="fill-slate-400 dark:fill-slate-500" />

        {/* Current sun marker */}
        {isDaylight ? (
          <g>
            <motion.circle
              cx={sunX}
              cy={sunY}
              r="7"
              className="fill-amber-400/30"
              animate={{ scale: [1, 1.35, 1], opacity: [0.45, 0.85, 0.45] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: `${sunX}px ${sunY}px` }}
            />
            <circle cx={sunX} cy={sunY} r="4" className="fill-amber-500 dark:fill-amber-400 stroke-white dark:stroke-slate-900" strokeWidth="1.5" />
          </g>
        ) : (
          <text x={cx} y={cy - 16} textAnchor="middle" className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono">
            Below horizon
          </text>
        )}
      </svg>

      <div className="flex items-center justify-between text-xs font-mono tabular-nums pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <div>
          <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Sunrise</span>
          <span className="text-slate-800 dark:text-slate-200 font-medium">{formatHourLabel(sunriseIso)}</span>
        </div>
        <div className="text-center">
          <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Daylight</span>
          <span className="text-slate-700 dark:text-slate-300">{formatDaylightDuration(daylightSeconds)}</span>
        </div>
        <div className="text-right">
          <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Sunset</span>
          <span className="text-slate-800 dark:text-slate-200 font-medium">{formatHourLabel(sunsetIso)}</span>
        </div>
      </div>
    </div>
  );
};
