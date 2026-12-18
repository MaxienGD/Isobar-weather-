import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Droplets, Wind } from 'lucide-react';
import { DailyForecast, IconStyle, UnitSystem } from '../types/weather';
import {
  degreesToCompass,
  describeUvIndex,
  describeWeatherCode,
  formatDayLabel,
  formatDaylightDuration,
  formatHourLabel,
  formatPrecipitation,
  formatTemp,
  formatWindSpeed,
} from '../utils/weatherCodes';
import { WeatherIcon } from './WeatherIcon';

interface SevenDayForecastProps {
  daily: DailyForecast[];
  unit: UnitSystem;
  iconStyle?: IconStyle;
  rangeFromHex?: string;
  rangeToHex?: string;
}

export const SevenDayForecast: React.FC<SevenDayForecastProps> = ({
  daily,
  unit,
  iconStyle = 'duotone',
  rangeFromHex = '#0284c7',
  rangeToHex = '#f59e0b',
}) => {
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  if (daily.length === 0) return null;

  const globalMin = Math.min(...daily.map((d) => d.temperatureMin));
  const globalMax = Math.max(...daily.map((d) => d.temperatureMax));
  const globalSpan = Math.max(1, globalMax - globalMin);

  return (
    <section id="seven-day" className="border-t border-slate-200 dark:border-slate-800 pt-7">
      <div className="flex items-baseline justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            7-Day Outlook
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Select any day to inspect solar hours, gusts, and precipitation totals
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 hidden sm:inline">
          Range {formatTemp(globalMin, unit)} to {formatTemp(globalMax, unit)}
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {daily.map((day, idx) => {
          const { dayName, dateShort } = formatDayLabel(day.date, idx);
          const condition = describeWeatherCode(day.weatherCode, true);
          const isExpanded = expandedDate === day.date;

          const leftPct = ((day.temperatureMin - globalMin) / globalSpan) * 100;
          const widthPct = Math.max(6, ((day.temperatureMax - day.temperatureMin) / globalSpan) * 100);
          const precip = formatPrecipitation(day.precipitationSum, unit);
          const wind = formatWindSpeed(day.windSpeedMax, unit);
          const gusts = formatWindSpeed(day.windGustsMax, unit);
          const uvInfo = describeUvIndex(day.uvIndexMax);

          return (
            <motion.div
              key={day.date}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.035, ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                type="button"
                onClick={() => setExpandedDate(isExpanded ? null : day.date)}
                aria-expanded={isExpanded}
                className="w-full px-4 sm:px-5 py-3.5 flex items-center gap-3 sm:gap-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
              >
                {/* Day & Date */}
                <div className="w-24 sm:w-28 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {dayName}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                    {dateShort}
                  </div>
                </div>

                {/* Condition icon + label */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-none sm:w-44">
                  <WeatherIcon code={day.weatherCode} isDay variant={iconStyle} size={22} className="shrink-0" />
                  <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
                    {condition.shortLabel}
                  </span>
                </div>

                {/* Precip probability */}
                <div className="hidden md:flex items-center gap-1.5 w-20 shrink-0 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <Droplets className="w-3.5 h-3.5 text-sky-500/80 shrink-0" />
                  <span>{day.precipitationProbabilityMax}%</span>
                </div>

                {/* Temperature Range Bar */}
                <div className="flex items-center gap-2.5 flex-1 min-w-[130px] max-w-xs ml-auto">
                  <span className="text-xs sm:text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400 w-9 text-right shrink-0">
                    {formatTemp(day.temperatureMin, unit)}
                  </span>
                  <div className="relative flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute top-0 bottom-0 rounded-full origin-left"
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        backgroundImage: `linear-gradient(to right, ${rangeFromHex}, ${rangeToHex})`,
                      }}
                    />
                  </div>
                  <span className="text-xs sm:text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 w-9 shrink-0">
                    {formatTemp(day.temperatureMax, unit)}
                  </span>
                </div>

                <motion.span
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                  className="inline-flex shrink-0"
                >
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 sm:px-5 pb-4 pt-2 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/70 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">Feels Like</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-medium mt-0.5 block">
                        {formatTemp(day.apparentTemperatureMin, unit)} / {formatTemp(day.apparentTemperatureMax, unit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">Precipitation</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-medium mt-0.5 block">
                        {precip.value} {precip.unitLabel} · {day.precipitationProbabilityMax}% chance
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">Peak Wind & Gusts</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-medium mt-0.5 inline-flex items-center gap-1">
                        <Wind className="w-3 h-3 text-slate-400" />
                        {wind.value} ({gusts.value}) {wind.unitLabel} {degreesToCompass(day.windDirectionDominant)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block">Sun & Peak UV</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-medium mt-0.5 block">
                        {formatHourLabel(day.sunrise)}–{formatHourLabel(day.sunset)} · {formatDaylightDuration(day.daylightDuration)} · UV {day.uvIndexMax.toFixed(1)} ({uvInfo.label})
                      </span>
                    </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};
