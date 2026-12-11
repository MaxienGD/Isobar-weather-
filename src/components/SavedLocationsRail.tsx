import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Bookmark, Plus, X } from 'lucide-react';
import { IconStyle, SavedLocation, StationSummary, UnitSystem } from '../types/weather';
import {
  describeWeatherCode,
  formatTemp,
  formatWindSpeed,
  getLocalStationClock,
} from '../utils/weatherCodes';
import { WeatherIcon } from './WeatherIcon';

interface SavedLocationsRailProps {
  locations: SavedLocation[];
  activeLocationId: string;
  summaries: Record<string, StationSummary>;
  unit: UnitSystem;
  iconStyle?: IconStyle;
  accentHex?: string;
  softTintBg?: string;
  onSelect: (loc: SavedLocation) => void;
  onRemove: (id: string) => void;
  onMoveToTop?: (id: string) => void;
  onAddStationClick?: () => void;
}

export const SavedLocationsRail: React.FC<SavedLocationsRailProps> = ({
  locations,
  activeLocationId,
  summaries,
  unit,
  iconStyle = 'duotone',
  accentHex,
  softTintBg,
  onSelect,
  onRemove,
  onMoveToTop,
  onAddStationClick,
}) => {
  // Keep every saved station's world clock synced to minute rollover without extra renders
  const [, setMinuteKey] = useState(() => Math.floor(Date.now() / 60000));

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = Math.floor(Date.now() / 60000);
      setMinuteKey((prev) => (prev === next ? prev : next));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <aside id="stations" className="w-full lg:w-72 xl:w-80 shrink-0 scroll-mt-20">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <Bookmark className="w-3.5 h-3.5" style={accentHex ? { color: accentHex } : undefined} />
          <span>Saved Stations</span>
          <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
            · {locations.length}
          </span>
        </div>

        {onAddStationClick && (
          <motion.button
            type="button"
            onClick={onAddStationClick}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </motion.button>
        )}
      </div>

      {locations.length === 0 ? (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400">
          No saved stations. Search for a city and click Save to monitor multiple locations.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
          <AnimatePresence initial={false}>
            {locations.map((loc, index) => {
              const isActive = loc.id === activeLocationId;
              const summary = summaries[loc.id];
              const condition = summary
                ? describeWeatherCode(summary.weatherCode, summary.isDay).shortLabel
                : 'Loading';
              const localClock = summary ? getLocalStationClock(summary.utcOffsetSeconds) : '--:--';
              const regionText = [loc.admin1, loc.country].filter(Boolean).join(', ');
              const windInfo =
                summary?.windSpeed !== undefined ? formatWindSpeed(summary.windSpeed, unit) : null;

              return (
                <motion.div
                  key={loc.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className={`group relative rounded-xl border transition-colors overflow-hidden ${
                    isActive
                      ? 'bg-white dark:bg-slate-900 shadow-xs'
                      : 'bg-white/75 dark:bg-slate-900/45 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                  style={
                    isActive && accentHex
                      ? {
                          borderColor: accentHex,
                          backgroundColor: softTintBg,
                        }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => onSelect(loc)}
                    className="w-full text-left p-3.5 pr-9 cursor-pointer block"
                  >
                    {/* Header Row: Station & Live Temperature */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {loc.name}
                          </span>
                        </div>
                        {regionText && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {regionText}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {summary ? (
                          <>
                            <WeatherIcon
                              code={summary.weatherCode}
                              isDay={summary.isDay}
                              variant={iconStyle}
                              size={24}
                            />
                            <span className="text-xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 text-right">
                              {formatTemp(summary.temperature, unit)}
                            </span>
                          </>
                        ) : (
                          <div className="h-6 w-14 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
                        )}
                      </div>
                    </div>

                    {/* Local Time & Condition Line */}
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 mt-2 truncate">
                      <span
                        className="font-mono font-medium tabular-nums"
                        style={isActive && accentHex ? { color: accentHex } : undefined}
                      >
                        {localClock}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{condition}</span>
                      {summary && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-400 dark:text-slate-500 shrink-0">
                            {summary.isDay ? 'Day' : 'Night'}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Micro-Telemetry Row: High/Low, Wind, Humidity */}
                    {summary && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-2 truncate">
                          {summary.tempMax !== undefined && summary.tempMin !== undefined && (
                            <span>
                              H {formatTemp(summary.tempMax, unit)} / L{' '}
                              {formatTemp(summary.tempMin, unit)}
                            </span>
                          )}
                          {windInfo && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {windInfo.value} {windInfo.unitLabel}
                              </span>
                            </>
                          )}
                          {summary.humidity !== undefined && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{Math.round(summary.humidity)}%</span>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </button>

                  {/* Station Actions: Pin to top & Remove (accessible on touch + desktop) */}
                  <div className="absolute top-2.5 right-2 flex flex-col items-center gap-1">
                    {locations.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemove(loc.id);
                        }}
                        aria-label={`Remove ${loc.name}`}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onMoveToTop && index > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveToTop(loc.id);
                        }}
                        aria-label={`Move ${loc.name} to top`}
                        title="Move to top"
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </aside>
  );
};
