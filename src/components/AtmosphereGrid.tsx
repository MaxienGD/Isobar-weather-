import React from 'react';
import { motion } from 'motion/react';
import { UnitSystem, WeatherBundle } from '../types/weather';
import {
  computeDewPointC,
  describeAqi,
  describeHumidityComfort,
  describeUvIndex,
  formatPressure,
  formatTemp,
  formatVisibility,
} from '../utils/weatherCodes';
import { SolarArc } from './SolarArc';
import { WindCompass } from './WindCompass';

interface AtmosphereGridProps {
  bundle: WeatherBundle;
  unit: UnitSystem;
}

export const AtmosphereGrid: React.FC<AtmosphereGridProps> = ({ bundle, unit }) => {
  const { current, daily, hourly, airQuality } = bundle;
  const today = daily[0];
  const currentHour = hourly[0];

  const pressure = formatPressure(current.pressureMsl, unit);
  const dewPointC = computeDewPointC(current.temperature, current.humidity);
  const comfortLabel = describeHumidityComfort(dewPointC);

  const aqiVal = airQuality.usAqi;
  const aqiInfo = describeAqi(aqiVal);
  const aqiPct = aqiVal !== null ? Math.min(100, Math.max(4, (aqiVal / 250) * 100)) : 0;

  const currentUv = airQuality.uvIndex ?? currentHour?.uvIndex ?? 0;
  const uvMax = today?.uvIndexMax ?? currentUv;
  const uvInfo = describeUvIndex(currentUv);
  const uvPct = Math.min(100, Math.max(4, (currentUv / 11) * 100));

  const visibility = formatVisibility(currentHour?.visibility ?? 10000, unit);

  return (
    <section id="atmosphere" className="border-t border-slate-200 dark:border-slate-800 pt-7 scroll-mt-20">
      <div className="mb-5">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Atmosphere & Air Quality
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Surface telemetry, wind vector, barometric pressure, solar cycle, and particulate readings
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* Wind Vector Compass */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26, delay: 0.02 }}
          className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            Wind & Gusts
          </div>
          <WindCompass
            speedKmh={current.windSpeed}
            gustsKmh={current.windGusts}
            directionDeg={current.windDirection}
            unit={unit}
          />
        </motion.div>

        {/* Air Quality Index */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26, delay: 0.06 }}
          className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Air Quality (US AQI)
              </span>
              <span className={`text-xs font-medium ${aqiInfo.toneClass}`}>
                {aqiInfo.label}
              </span>
            </div>

            <div className="flex items-baseline">
              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {aqiVal !== null ? Math.round(aqiVal) : '--'}
              </span>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 ml-1.5">
                AQI
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {aqiInfo.description}
            </p>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${aqiPct}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className={`h-full rounded-full ${aqiInfo.barColor}`}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
              <span>PM2.5 {airQuality.pm25 !== null ? `${airQuality.pm25.toFixed(1)} µg/m³` : '--'}</span>
              <span>PM10 {airQuality.pm10 !== null ? `${airQuality.pm10.toFixed(1)}` : '--'}</span>
              <span>O₃ {airQuality.ozone !== null ? `${Math.round(airQuality.ozone)}` : '--'}</span>
            </div>
          </div>
        </motion.div>

        {/* Solar Cycle */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26, delay: 0.1 }}
          className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Solar Trajectory
          </div>
          {today ? (
            <SolarArc
              sunriseIso={today.sunrise}
              sunsetIso={today.sunset}
              currentLocalIso={current.time}
              daylightSeconds={today.daylightDuration}
            />
          ) : (
            <div className="text-xs text-slate-400">Solar telemetry unavailable</div>
          )}
        </motion.div>

        {/* Barometric Pressure */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26, delay: 0.14 }}
          className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
        >
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
              Barometric Pressure
            </div>
            <div className="flex items-baseline">
              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {pressure.value}
              </span>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 ml-1.5">
                {pressure.unitLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {current.pressureMsl >= 1020
                ? 'High-pressure ridge · Settled atmosphere'
                : current.pressureMsl <= 1005
                ? 'Low-pressure trough · Active weather'
                : 'Near standard sea-level pressure (1013 hPa)'}
            </p>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <span>Surface {formatPressure(current.surfacePressure, unit).value} {pressure.unitLabel}</span>
            <span>Elevation {Math.round(bundle.elevation)} m</span>
          </div>
        </motion.div>

        {/* Humidity & Dew Point */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26, delay: 0.18 }}
          className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Humidity & Dew Point
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                {comfortLabel}
              </span>
            </div>
            <div className="flex items-baseline">
              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {Math.round(current.humidity)}
              </span>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 ml-1">
                %
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Dew point is {formatTemp(dewPointC, unit)} right now
            </p>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, Math.max(2, current.humidity))}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-sky-500 dark:bg-sky-400"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1">
              <span>Cloud cover {Math.round(current.cloudCover)}%</span>
              <span>Visibility {visibility.value} {visibility.unitLabel}</span>
            </div>
          </div>
        </motion.div>

        {/* UV Index */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26, delay: 0.22 }}
          className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                UV Radiation Index
              </span>
              <span className={`text-xs font-medium ${uvInfo.toneClass}`}>
                {uvInfo.label}
              </span>
            </div>
            <div className="flex items-baseline">
              <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {currentUv.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 ml-1.5">
                UV
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {uvInfo.advice}
            </p>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-600 relative">
              <motion.div
                initial={{ left: '0%' }}
                animate={{ left: `${uvPct}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className="w-2.5 h-2.5 rounded-full bg-white dark:bg-slate-950 border-2 border-slate-900 dark:border-white absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1">
              <span>Today peak {uvMax.toFixed(1)}</span>
              <span>{current.isDay ? 'Daylight exposure' : 'Nighttime'}</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
