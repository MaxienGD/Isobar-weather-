import React, { memo } from 'react';

interface SnowflakeSpec {
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
}

const FLAKES: SnowflakeSpec[] = [
  { leftPct: 5, sizePx: 4, durationSec: 13, delaySec: -2, opacity: 0.45 },
  { leftPct: 12, sizePx: 6, durationSec: 17, delaySec: -8, opacity: 0.35 },
  { leftPct: 19, sizePx: 3.5, durationSec: 11, delaySec: -5, opacity: 0.5 },
  { leftPct: 26, sizePx: 5, durationSec: 15, delaySec: -11, opacity: 0.4 },
  { leftPct: 33, sizePx: 4, durationSec: 14, delaySec: -3, opacity: 0.38 },
  { leftPct: 41, sizePx: 6, durationSec: 18, delaySec: -9, opacity: 0.32 },
  { leftPct: 48, sizePx: 3.5, durationSec: 12, delaySec: -6, opacity: 0.48 },
  { leftPct: 55, sizePx: 5, durationSec: 16, delaySec: -1, opacity: 0.42 },
  { leftPct: 62, sizePx: 4, durationSec: 13.5, delaySec: -7, opacity: 0.36 },
  { leftPct: 69, sizePx: 5.5, durationSec: 15.5, delaySec: -12, opacity: 0.4 },
  { leftPct: 76, sizePx: 3.5, durationSec: 11.5, delaySec: -4, opacity: 0.52 },
  { leftPct: 83, sizePx: 5, durationSec: 17.5, delaySec: -10, opacity: 0.35 },
  { leftPct: 90, sizePx: 4, durationSec: 14.5, delaySec: -2.5, opacity: 0.44 },
  { leftPct: 95, sizePx: 6, durationSec: 16.5, delaySec: -8.5, opacity: 0.3 },
];

export const SnowfallOverlay = memo(function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-20"
    >
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="absolute top-0 rounded-full bg-sky-300/60 dark:bg-white/65 animate-christmas-snow"
          style={{
            left: `${flake.leftPct}%`,
            width: `${flake.sizePx}px`,
            height: `${flake.sizePx}px`,
            opacity: flake.opacity,
            animationDuration: `${flake.durationSec}s`,
            animationDelay: `${flake.delaySec}s`,
          }}
        />
      ))}
    </div>
  );
});
