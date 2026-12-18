import React, { memo, useEffect, useRef, useState } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';
import {
  ClockStyle,
  IconStyle,
  SavedLocation,
  UnitSystem,
  WeatherBundle,
} from '../types/weather';
import {
  describeWeatherCode,
  formatCoords,
  formatPrecipitation,
  formatTemp,
  formatWindSpeed,
} from '../utils/weatherCodes';
import { WeatherIcon } from './WeatherIcon';

interface ChronosClockHeroProps {
  location: SavedLocation;
  bundle: WeatherBundle;
  unit: UnitSystem;
  clockStyle: ClockStyle;
  iconStyle: IconStyle;
  accentHex: string;
  softTintBg: string;
  onChangeClockStyle: (style: ClockStyle) => void;
}

function getStationNowParts(nowMs: number, utcOffsetSeconds: number) {
  const local = new Date(nowMs + utcOffsetSeconds * 1000);
  const hours = local.getUTCHours();
  const minutes = local.getUTCMinutes();
  const seconds = local.getUTCSeconds();
  const weekday = local.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const dateLabel = local.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return { hours, minutes, seconds, weekday, dateLabel };
}

/** Static dial face memoized so the 1-second tick only moves the 3 hands */
const ClockDialStatic = memo(function ClockDialStatic() {
  return (
    <>
      {/* Outer bezel & dial face */}
      <circle
        cx="0"
        cy="0"
        r="60"
        className="fill-slate-50 dark:fill-slate-950 stroke-emerald-600/30 dark:stroke-emerald-400/25"
        strokeWidth="2.2"
      />
      <circle
        cx="0"
        cy="0"
        r="55.5"
        fill="none"
        className="stroke-rose-500/25 dark:stroke-rose-400/20"
        strokeWidth="0.9"
      />

      {/* 60 minute & hour indices */}
      {Array.from({ length: 60 }).map((_, i) => {
        const isHour = i % 5 === 0;
        const isQuarter = i % 15 === 0;
        return (
          <line
            key={i}
            x1="0"
            y1="-55"
            x2="0"
            y2={isQuarter ? '-47' : isHour ? '-49.5' : '-52.5'}
            className={
              isQuarter
                ? 'stroke-slate-800 dark:stroke-slate-100'
                : isHour
                  ? 'stroke-slate-500 dark:stroke-slate-400'
                  : 'stroke-slate-300/75 dark:stroke-slate-700'
            }
            strokeWidth={isQuarter ? '2.2' : isHour ? '1.5' : '0.9'}
            strokeLinecap="round"
            transform={`rotate(${i * 6})`}
          />
        );
      })}

      {/* Festive 4-point Christmas North Star at 12 o'clock */}
      <path
        d="M 0 -41 L 1.6 -37 L 5.5 -35.5 L 1.6 -34 L 0 -30 L -1.6 -34 L -5.5 -35.5 L -1.6 -37 Z"
        fill="#f59e0b"
      />
      <text
        x="38"
        y="0"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono font-medium"
      >
        3
      </text>
      <text
        x="0"
        y="38"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono font-medium"
      >
        6
      </text>
      <text
        x="-38"
        y="0"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono font-medium"
      >
        9
      </text>
    </>
  );
});

const HollySprig = memo(function HollySprig() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 18 18"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M9 11 C6 9 3 10 2 12 C4 13 6 14 9 11 Z"
        fill="#15803d"
      />
      <path
        d="M9 11 C12 9 15 10 16 12 C14 13 12 14 9 11 Z"
        fill="#16a34a"
      />
      <circle cx="7.4" cy="8.5" r="2.2" fill="#dc2626" />
      <circle cx="10.8" cy="8.5" r="2.2" fill="#ef4444" />
      <circle cx="9.1" cy="6" r="2" fill="#b91c1c" />
    </svg>
  );
});

const clockVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 38,
    scale: 0.96,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -38,
    scale: 0.96,
  }),
};

interface LiveClockPanelProps {
  utcOffsetSeconds: number;
  clockStyle: ClockStyle;
  swipeDirection: 1 | -1;
  accentHex: string;
}

/** Isolated 1s clock ticker so hero weather telemetry never re-renders every second */
const LiveClockPanel = memo(function LiveClockPanel({
  utcOffsetSeconds,
  clockStyle,
  swipeDirection,
  accentHex,
}: LiveClockPanelProps) {
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [anchor12hSec] = useState(() => Math.floor(Date.now() / 1000 / 43200) * 43200);

  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Math.floor(Date.now() / 1000);
      setNowSec((prev) => (prev === current ? prev : current));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const nowMs = nowSec * 1000;
  const { hours, minutes, seconds, weekday, dateLabel } = getStationNowParts(
    nowMs,
    utcOffsetSeconds
  );
  const hh = hours.toString().padStart(2, '0');
  const mm = minutes.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';

  // Monotonic cumulative angles anchored to exact 12h UTC boundary so hands never rewind 354° at :00
  const localTotalSec = nowSec - anchor12hSec + utcOffsetSeconds;
  const secondAngle = localTotalSec * 6;
  const minuteAngle = (localTotalSec / 60) * 6;
  const hourAngle = (localTotalSec / 3600) * 30;

  return (
    <div className="relative flex items-center min-h-[124px] w-full overflow-hidden">
      <AnimatePresence mode="popLayout" custom={swipeDirection} initial={false}>
        {clockStyle === 'analog' ? (
          <motion.div
            key="analog"
            custom={swipeDirection}
            variants={clockVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.65 }}
            className="flex items-center gap-5 w-full will-change-transform"
          >
            <motion.svg
              width="124"
              height="124"
              viewBox="0 0 128 128"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24 }}
              className="w-28 h-28 sm:w-31 sm:h-31 shrink-0 select-none cursor-pointer"
              aria-label={`Analog clock showing ${hh}:${mm}`}
            >
              <g transform="translate(64, 64)">
                <ClockDialStatic />

                {/* Hour hand */}
                <motion.g
                  initial={false}
                  animate={{ rotate: hourAngle }}
                  transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                >
                  <circle cx="0" cy="0" r="56" fill="transparent" stroke="none" pointerEvents="none" />
                  <line
                    x1="0"
                    y1="7"
                    x2="0"
                    y2="-31"
                    className="stroke-slate-900 dark:stroke-slate-100"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                </motion.g>

                {/* Minute hand */}
                <motion.g
                  initial={false}
                  animate={{ rotate: minuteAngle }}
                  transition={{ type: 'spring', stiffness: 240, damping: 26 }}
                >
                  <circle cx="0" cy="0" r="56" fill="transparent" stroke="none" pointerEvents="none" />
                  <line
                    x1="0"
                    y1="9"
                    x2="0"
                    y2="-44"
                    className="stroke-slate-700 dark:stroke-slate-300"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </motion.g>

                {/* Second hand with counterweight */}
                <motion.g
                  initial={false}
                  animate={{ rotate: secondAngle }}
                  transition={{ type: 'spring', stiffness: 340, damping: 22 }}
                >
                  <circle cx="0" cy="0" r="56" fill="transparent" stroke="none" pointerEvents="none" />
                  <line
                    x1="0"
                    y1="13"
                    x2="0"
                    y2="-49"
                    stroke={accentHex}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <circle cx="0" cy="11" r="2.2" fill={accentHex} />
                </motion.g>

                {/* Warm gold center jewel cap */}
                <circle cx="0" cy="0" r="4.2" fill="#f59e0b" />
                <circle cx="0" cy="0" r="1.7" className="fill-white dark:fill-slate-950" />
              </g>
            </motion.svg>

            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {hh}:{mm}
                </span>
                <span
                  className="text-sm font-mono font-semibold tabular-nums"
                  style={{ color: accentHex }}
                >
                  :{ss}
                </span>
              </div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-1">
                {weekday}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                <span>{dateLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{ampm}</span>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="digital"
            custom={swipeDirection}
            variants={clockVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.65 }}
            className="w-full will-change-transform"
          >
            <div className="flex items-baseline gap-1.5">
              <span className="text-5xl sm:text-6xl font-display font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50 leading-none">
                {hh}
                <span className="opacity-85">:</span>
                {mm}
              </span>
              <span
                className="text-xl sm:text-2xl font-mono font-semibold tabular-nums"
                style={{ color: accentHex }}
              >
                {ss}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 mt-2.5">
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {weekday}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {dateLabel}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

export const ChronosClockHero: React.FC<ChronosClockHeroProps> = ({
  location,
  bundle,
  unit,
  clockStyle,
  iconStyle,
  accentHex,
  softTintBg,
  onChangeClockStyle,
}) => {
  const [swipeDirection, setSwipeDirection] = useState<1 | -1>(1);

  const dragX = useMotionValue(0);
  const dragOpacity = useTransform(dragX, [-56, 0, 56], [0.7, 1, 0.7]);
  const dragScale = useTransform(dragX, [-56, 0, 56], [0.97, 1, 0.97]);
  const swipeStateRef = useRef<{
    active: boolean;
    lockedAxis: 'x' | 'y' | null;
    startX: number;
    startY: number;
    lastDx: number;
    startTime: number;
  }>({
    active: false,
    lockedAxis: null,
    startX: 0,
    startY: 0,
    lastDx: 0,
    startTime: 0,
  });

  const beginSwipe = (x: number, y: number, target: EventTarget | null) => {
    if (target instanceof HTMLElement && target.closest('button, a, input')) {
      return;
    }
    swipeStateRef.current = {
      active: true,
      lockedAxis: null,
      startX: x,
      startY: y,
      lastDx: 0,
      startTime: Date.now(),
    };
  };

  const moveSwipe = (x: number, y: number) => {
    const st = swipeStateRef.current;
    if (!st.active) return;
    const dx = x - st.startX;
    const dy = y - st.startY;

    if (!st.lockedAxis) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        st.lockedAxis = 'y';
        return;
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) >= Math.abs(dy)) {
        st.lockedAxis = 'x';
      } else {
        return;
      }
    }

    if (st.lockedAxis === 'x') {
      st.lastDx = dx;
      const damped = Math.max(-44, Math.min(44, dx * 0.4));
      dragX.set(damped);
    }
  };

  const endSwipe = () => {
    const st = swipeStateRef.current;
    if (!st.active) return;
    const wasHorizontal = st.lockedAxis === 'x';
    const dx = st.lastDx;
    const elapsed = Math.max(1, Date.now() - st.startTime);
    const velocity = Math.abs(dx) / elapsed;
    st.active = false;
    st.lockedAxis = null;

    if (wasHorizontal && (Math.abs(dx) >= 34 || (Math.abs(dx) >= 16 && velocity > 0.3))) {
      const dir: 1 | -1 = dx < 0 ? 1 : -1;
      const nextStyle: ClockStyle = clockStyle === 'digital' ? 'analog' : 'digital';
      dragX.set(0);
      setSwipeDirection(dir);
      onChangeClockStyle(nextStyle);
    } else {
      animate(dragX, 0, { type: 'spring', stiffness: 460, damping: 32 });
    }
  };

  const conditionInfo = describeWeatherCode(bundle.current.weatherCode, bundle.current.isDay);
  const todayForecast = bundle.daily[0];
  const windInfo = formatWindSpeed(bundle.current.windSpeed, unit);
  const precipInfo = formatPrecipitation(bundle.current.precipitation, unit);
  const regionSubtitle = [location.admin1, location.country].filter(Boolean).join(', ');

  return (
    <motion.section
      id="current"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      style={{ touchAction: 'pan-y' }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) beginSwipe(t.clientX, t.clientY, e.target);
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) moveSwipe(t.clientX, t.clientY);
      }}
      onTouchEnd={endSwipe}
      onTouchCancel={endSwipe}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button === 0) {
          beginSwipe(e.clientX, e.clientY, e.target);
        }
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') {
          moveSwipe(e.clientX, e.clientY);
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerType === 'mouse') endSwipe();
      }}
      onPointerCancel={(e) => {
        if (e.pointerType === 'mouse') endSwipe();
      }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden select-none sm:select-auto"
    >
      {/* Top Location Header with subtle Holly accent */}
      <div
        className="px-6 sm:px-8 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-300"
        style={{ backgroundColor: softTintBg }}
      >
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              {location.name}
            </h1>
            <HollySprig />
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {regionSubtitle && (
              <>
                <span>{regionSubtitle}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-mono tabular-nums">
              {formatCoords(location.latitude, location.longitude)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {(() => {
                const sign = bundle.utcOffsetSeconds >= 0 ? '+' : '-';
                const absMin = Math.round(Math.abs(bundle.utcOffsetSeconds) / 60);
                const hrs = Math.floor(absMin / 60);
                const mins = absMin % 60;
                const offsetStr = mins > 0 ? `${hrs}:${mins.toString().padStart(2, '0')}` : `${hrs}`;
                return `${bundle.timezoneAbbreviation} (UTC${sign}${offsetStr})`;
              })()}
            </span>
          </div>
        </div>
      </div>

      {/* Chronus Flex Split: Live Clock (Swipeable Digital <-> Analog) + Weather Observation */}
      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <motion.div
          style={{ x: dragX, opacity: dragOpacity, scale: dragScale }}
          className="lg:col-span-5 lg:border-r lg:border-slate-100 lg:dark:border-slate-800/80 lg:pr-6 cursor-grab active:cursor-grabbing will-change-transform"
        >
          <LiveClockPanel
            utcOffsetSeconds={bundle.utcOffsetSeconds}
            clockStyle={clockStyle}
            swipeDirection={swipeDirection}
            accentHex={accentHex}
          />
        </motion.div>

        {/* Right: Current Weather Observation */}
        <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <motion.div
              whileHover={{ scale: 1.08, rotate: 4 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="shrink-0"
            >
              <WeatherIcon
                code={bundle.current.weatherCode}
                isDay={bundle.current.isDay}
                variant={iconStyle}
                size={64}
              />
            </motion.div>
            <div>
              <div className="text-5xl sm:text-6xl font-mono font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-50 leading-none">
                {formatTemp(bundle.current.temperature, unit)}
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2 text-sm text-slate-600 dark:text-slate-300">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {conditionInfo.label}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Feels like {formatTemp(bundle.current.apparentTemperature, unit)}
                </span>
                {todayForecast && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      H {formatTemp(todayForecast.temperatureMax, unit)} / L{' '}
                      {formatTemp(todayForecast.temperatureMin, unit)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Surface Telemetry Strip */}
      <div className="px-6 sm:px-8 py-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-5 bg-slate-50/50 dark:bg-slate-950/30">
        {[
          { label: 'Wind', val: `${windInfo.value} ${windInfo.unitLabel}` },
          { label: 'Humidity', val: `${Math.round(bundle.current.humidity)}%` },
          { label: 'Precipitation', val: `${precipInfo.value} ${precipInfo.unitLabel}` },
          { label: 'Cloud Cover', val: `${Math.round(bundle.current.cloudCover)}%` },
        ].map((item) => (
          <div key={item.label}>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">{item.label}</span>
            <span className="text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block">
              {item.val}
            </span>
          </div>
        ))}
      </div>
    </motion.section>
  );
};
