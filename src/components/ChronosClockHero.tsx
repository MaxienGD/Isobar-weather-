import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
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
  isSaved: boolean;
  canUnsave: boolean;
  onToggleSave: () => void;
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

export const ChronosClockHero: React.FC<ChronosClockHeroProps> = ({
  location,
  bundle,
  unit,
  clockStyle,
  iconStyle,
  accentHex,
  softTintBg,
  isSaved,
  canUnsave,
  onToggleSave,
  onChangeClockStyle,
}) => {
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
    bundle.utcOffsetSeconds
  );
  const hh = hours.toString().padStart(2, '0');
  const mm = minutes.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';

  const conditionInfo = describeWeatherCode(bundle.current.weatherCode, bundle.current.isDay);
  const todayForecast = bundle.daily[0];
  const windInfo = formatWindSpeed(bundle.current.windSpeed, unit);
  const precipInfo = formatPrecipitation(bundle.current.precipitation, unit);
  const regionSubtitle = [location.admin1, location.country].filter(Boolean).join(', ');

  // Monotonic cumulative angles anchored to exact 12h UTC boundary so hands never rewind 354° at :00
  const localTotalSec = nowSec - anchor12hSec + bundle.utcOffsetSeconds;
  const secondAngle = localTotalSec * 6;
  const minuteAngle = (localTotalSec / 60) * 6;
  const hourAngle = (localTotalSec / 3600) * 30;

  return (
    <motion.section
      id="current"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden"
    >
      {/* Top Location & Station Action Strip */}
      <div
        className="px-6 sm:px-8 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors duration-300"
        style={{ backgroundColor: softTintBg }}
      >
        <div>
          <motion.h1
            key={location.id}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25 }}
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance"
          >
            {location.name}
          </motion.h1>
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

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <div
            role="group"
            aria-label="Clock face style"
            className="inline-flex items-center p-0.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700"
          >
            {(['digital', 'analog'] as ClockStyle[]).map((styleOption) => {
              const active = clockStyle === styleOption;
              return (
                <button
                  key={styleOption}
                  type="button"
                  onClick={() => onChangeClockStyle(styleOption)}
                  className={`relative px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="clock-style-active"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-slate-900 dark:bg-slate-100"
                    />
                  )}
                  <span className="relative z-10 capitalize">{styleOption}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            onClick={onToggleSave}
            disabled={isSaved && !canUnsave}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isSaved
                ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                : 'bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
            } disabled:opacity-50`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5" style={{ color: accentHex }} />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" />
                <span>Save</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Chronus Flex Split: Live Clock + Weather Observation */}
      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Chronus Live Clock Module */}
        <div className="lg:col-span-5 flex items-center gap-5 lg:border-r lg:border-slate-100 lg:dark:border-slate-800/80 lg:pr-6">
          <AnimatePresence mode="wait">
            {clockStyle === 'analog' ? (
              <motion.div
                key="analog"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="flex items-center gap-5"
              >
                <svg
                  width="128"
                  height="128"
                  viewBox="0 0 128 128"
                  className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 select-none"
                  aria-label={`Analog clock showing ${hh}:${mm}`}
                >
                  <g transform="translate(64, 64)">
                    {/* Outer bezel & dial face */}
                    <circle
                      cx="0"
                      cy="0"
                      r="60"
                      className="fill-slate-50 dark:fill-slate-950 stroke-slate-200 dark:stroke-slate-700"
                      strokeWidth="2"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r="55.5"
                      fill="none"
                      className="stroke-slate-200/60 dark:stroke-slate-800"
                      strokeWidth="0.75"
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

                    {/* Cardinal dial numerals */}
                    <text
                      x="0"
                      y="-36"
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-slate-600 dark:fill-slate-300 text-[9px] font-mono font-semibold"
                    >
                      12
                    </text>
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

                    {/* Hour hand (symmetrical transparent circle ensures exact (0,0) pivot across all SVG engines) */}
                    <motion.g
                      initial={false}
                      animate={{ rotate: hourAngle }}
                      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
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
                      transition={{ type: 'spring', stiffness: 220, damping: 25 }}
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

                    {/* Second hand with Chronus spring tick + counterweight */}
                    <motion.g
                      initial={false}
                      animate={{ rotate: secondAngle }}
                      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    >
                      <circle cx="0" cy="0" r="56" fill="transparent" stroke="none" pointerEvents="none" />
                      <line
                        x1="0"
                        y1="13"
                        x2="0"
                        y2="-49"
                        stroke={accentHex}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      <circle cx="0" cy="11" r="2.2" fill={accentHex} />
                    </motion.g>

                    {/* Center arbor cap */}
                    <circle cx="0" cy="0" r="4.2" fill={accentHex} />
                    <circle
                      cx="0"
                      cy="0"
                      r="1.7"
                      className="fill-white dark:fill-slate-950"
                    />
                  </g>
                </svg>

                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {hh}:{mm}
                    </span>
                    <div className="overflow-hidden h-5 flex items-center">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={ss}
                          initial={{ y: 8, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: -8, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                          className="text-sm font-mono font-semibold tabular-nums inline-block"
                          style={{ color: accentHex }}
                        >
                          :{ss}
                        </motion.span>
                      </AnimatePresence>
                    </div>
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
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              >
                <div className="flex items-baseline gap-1.5">
                  <span className="text-5xl sm:text-6xl font-display font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50 leading-none">
                    {hh}
                    <motion.span
                      animate={{ opacity: [1, 0.35, 1] }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      :
                    </motion.span>
                    {mm}
                  </span>
                  <div className="overflow-hidden h-7 sm:h-8 flex items-center">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={ss}
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -10, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                        className="text-xl sm:text-2xl font-mono font-semibold tabular-nums inline-block"
                        style={{ color: accentHex }}
                      >
                        {ss}
                      </motion.span>
                    </AnimatePresence>
                  </div>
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

        {/* Right: Current Weather Observation */}
        <motion.div
          key={`${location.id}-${unit}`}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
        >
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
        </motion.div>
      </div>

      {/* Surface Telemetry Strip */}
      <div className="px-6 sm:px-8 py-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-5 bg-slate-50/50 dark:bg-slate-950/30">
        {[
          { label: 'Wind', val: `${windInfo.value} ${windInfo.unitLabel}` },
          { label: 'Humidity', val: `${Math.round(bundle.current.humidity)}%` },
          { label: 'Precipitation', val: `${precipInfo.value} ${precipInfo.unitLabel}` },
          { label: 'Cloud Cover', val: `${Math.round(bundle.current.cloudCover)}%` },
        ].map((item) => (
          <motion.div
            key={item.label}
            whileHover={{ y: -2 }}
            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          >
            <span className="text-xs text-slate-500 dark:text-slate-400 block">{item.label}</span>
            <span className="text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block">
              {item.val}
            </span>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
};
