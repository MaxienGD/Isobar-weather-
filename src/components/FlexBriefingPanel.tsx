import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { AgendaItem, UnitSystem, WeatherBundle } from '../types/weather';
import {
  describeWeatherCode,
  formatHourLabel,
  formatTemp,
  formatWindSpeed,
} from '../utils/weatherCodes';

interface FlexBriefingPanelProps {
  bundle: WeatherBundle;
  unit: UnitSystem;
  accentHex: string;
  agenda: AgendaItem[];
  onAddAgenda: (text: string, time?: string) => void;
  onToggleAgenda: (id: string) => void;
  onRemoveAgenda: (id: string) => void;
}

export const FlexBriefingPanel: React.FC<FlexBriefingPanelProps> = ({
  bundle,
  unit,
  accentHex,
  agenda,
  onAddAgenda,
  onToggleAgenda,
  onRemoveAgenda,
}) => {
  const [newText, setNewText] = useState('');
  const [newTime, setNewTime] = useState('');

  const briefing = useMemo(() => {
    const next24 = bundle.hourly;
    if (next24.length === 0) return [];

    const maxTempPt = next24.reduce((a, b) => (b.temperature > a.temperature ? b : a), next24[0]);
    const minTempPt = next24.reduce((a, b) => (b.temperature < a.temperature ? b : a), next24[0]);
    const wetHours = next24.filter((h) => h.precipitationProbability >= 40 || h.precipitation > 0.2);
    const maxWindPt = next24.reduce((a, b) => (b.windSpeed > a.windSpeed ? b : a), next24[0]);
    const peakUvPt = next24.reduce((a, b) => (b.uvIndex > a.uvIndex ? b : a), next24[0]);

    const items: { label: string; detail: string }[] = [
      {
        label: 'Thermal Window',
        detail: `Peaks at ${formatTemp(maxTempPt.temperature, unit)} around ${formatHourLabel(
          maxTempPt.time
        )}; cools to ${formatTemp(minTempPt.temperature, unit)} near ${formatHourLabel(
          minTempPt.time
        )}.`,
      },
    ];

    if (wetHours.length > 0) {
      const firstWet = wetHours[0];
      const cond = describeWeatherCode(firstWet.weatherCode, firstWet.isDay).shortLabel.toLowerCase();
      items.push({
        label: 'Precipitation Window',
        detail: `Expect ${cond} chances (${firstWet.precipitationProbability}%+) starting around ${formatHourLabel(
          firstWet.time
        )} across ${wetHours.length} upcoming hour${wetHours.length > 1 ? 's' : ''}.`,
      });
    } else {
      items.push({
        label: 'Dry Conditions',
        detail: 'Low precipitation probability across the next 24 hours.',
      });
    }

    const peakWind = formatWindSpeed(maxWindPt.windSpeed, unit);
    items.push({
      label: 'Wind & Solar',
      detail: `Peak breeze ${peakWind.value} ${peakWind.unitLabel} at ${formatHourLabel(
        maxWindPt.time
      )} · Max UV ${peakUvPt.uvIndex.toFixed(1)} around ${formatHourLabel(peakUvPt.time)}.`,
    });

    return items;
  }, [bundle, unit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;
    onAddAgenda(trimmed, newTime.trim() || undefined);
    setNewText('');
    setNewTime('');
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Meteorological Briefing */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            24-Hour Weather Briefing
          </h2>
          <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
            {bundle.location.name}
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {briefing.map((row, idx) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.05 }}
              className="py-3 first:pt-0 last:pb-0"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {row.label}
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                {row.detail}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Right: Chronus Flex Agenda & Reminders */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Daily Agenda
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
              {agenda.filter((i) => !i.done).length} open
            </span>
          </div>

          {agenda.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              No reminders yet. Add a time-sensitive task or outdoor plan below.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-44 overflow-y-auto pr-1">
              <AnimatePresence initial={false}>
                {agenda.map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="py-2.5 flex items-center justify-between gap-3 group"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleAgenda(item.id)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer flex-1"
                    >
                      <motion.span
                        whileTap={{ scale: 0.82 }}
                        animate={item.done ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                        transition={{ duration: 0.22 }}
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                          item.done
                            ? 'border-transparent text-white dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                        style={item.done ? { backgroundColor: accentHex } : undefined}
                      >
                        {item.done && <Check className="w-3 h-3" />}
                      </motion.span>
                      <span
                        className={`text-sm truncate transition-colors ${
                          item.done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {item.text}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.time && (
                        <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                          {item.time}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveAgenda(item.id)}
                        aria-label={`Delete ${item.text}`}
                        className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2">
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Add reminder or plan..."
            aria-label="New agenda reminder"
            className="flex-1 min-w-0 h-9 px-3 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
          />
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            aria-label="Optional reminder time"
            className="w-24 h-9 px-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={!newText.trim()}
            className="h-9 px-3 inline-flex items-center gap-1 text-xs font-medium rounded-lg text-white dark:text-slate-950 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: accentHex }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>
      </div>
    </section>
  );
};
