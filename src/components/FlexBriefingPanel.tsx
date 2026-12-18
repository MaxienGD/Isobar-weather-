import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { CloudRain, SunMedium, Thermometer, Wind } from 'lucide-react';
import { UnitSystem, WeatherBundle } from '../types/weather';
import {
  describeWeatherCode,
  formatHourLabel,
  formatTemp,
  formatWindSpeed,
} from '../utils/weatherCodes';

interface FlexBriefingPanelProps {
  bundle: WeatherBundle;
  unit: UnitSystem;
}

export const FlexBriefingPanel: React.FC<FlexBriefingPanelProps> = ({
  bundle,
  unit,
}) => {
  const briefing = useMemo(() => {
    const next24 = bundle.hourly;
    if (next24.length === 0) return [];

    const maxTempPt = next24.reduce((a, b) => (b.temperature > a.temperature ? b : a), next24[0]);
    const minTempPt = next24.reduce((a, b) => (b.temperature < a.temperature ? b : a), next24[0]);
    const wetHours = next24.filter((h) => h.precipitationProbability >= 40 || h.precipitation > 0.2);
    const maxWindPt = next24.reduce((a, b) => (b.windSpeed > a.windSpeed ? b : a), next24[0]);
    const peakUvPt = next24.reduce((a, b) => (b.uvIndex > a.uvIndex ? b : a), next24[0]);

    const items: { label: string; detail: string; kind: 'thermal' | 'precip' | 'wind' }[] = [
      {
        label: 'Thermal Window',
        kind: 'thermal',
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
        kind: 'precip',
        detail: `Expect ${cond} chances (${firstWet.precipitationProbability}%+) starting around ${formatHourLabel(
          firstWet.time
        )} across ${wetHours.length} upcoming hour${wetHours.length > 1 ? 's' : ''}.`,
      });
    } else {
      items.push({
        label: 'Dry Conditions',
        kind: 'precip',
        detail: 'Low precipitation probability across the next 24 hours.',
      });
    }

    const peakWind = formatWindSpeed(maxWindPt.windSpeed, unit);
    items.push({
      label: 'Wind & Solar',
      kind: 'wind',
      detail: `Peak breeze ${peakWind.value} ${peakWind.unitLabel} at ${formatHourLabel(
        maxWindPt.time
      )} · Max UV ${peakUvPt.uvIndex.toFixed(1)} around ${formatHourLabel(peakUvPt.time)}.`,
    });

    return items;
  }, [bundle, unit]);

  return (
    <section aria-label="24-Hour Weather Briefing">
      <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            24-Hour Weather Briefing
          </h2>
          <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
            {bundle.location.name}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800/80">
          {briefing.map((row, idx) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ x: 2 }}
              transition={{ duration: 0.24, delay: idx * 0.05 }}
              className="py-3 first:pt-0 last:pb-0 md:py-0 md:px-5 md:first:pl-0 md:last:pr-0 flex items-start gap-2.5"
            >
              <span className="mt-0.5 shrink-0 text-slate-400 dark:text-slate-500">
                {row.kind === 'thermal' ? (
                  <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                ) : row.kind === 'precip' ? (
                  row.label === 'Dry Conditions' ? (
                    <SunMedium className="w-3.5 h-3.5 text-sky-500" />
                  ) : (
                    <CloudRain className="w-3.5 h-3.5 text-sky-500" />
                  )
                ) : (
                  <Wind className="w-3.5 h-3.5 text-teal-500" />
                )}
              </span>
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {row.label}
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                  {row.detail}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
