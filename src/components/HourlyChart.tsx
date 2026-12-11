import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { HourlyPoint, IconStyle, UnitSystem } from '../types/weather';
import {
  describeWeatherCode,
  formatHourLabel,
  formatPrecipitation,
  formatTemp,
  formatTempValue,
  formatWindSpeed,
} from '../utils/weatherCodes';
import { WeatherIcon } from './WeatherIcon';

export type HourlyMetric = 'temperature' | 'precipitation' | 'wind' | 'uv';

interface HourlyChartProps {
  hourly: HourlyPoint[];
  unit: UnitSystem;
  iconStyle?: IconStyle;
  accentHex?: string;
}

const METRIC_TABS: { id: HourlyMetric; label: string }[] = [
  { id: 'temperature', label: 'Temperature' },
  { id: 'precipitation', label: 'Precipitation' },
  { id: 'wind', label: 'Wind' },
  { id: 'uv', label: 'UV Index' },
];

export const HourlyChart: React.FC<HourlyChartProps> = ({
  hourly,
  unit,
  iconStyle = 'duotone',
  accentHex,
}) => {
  const [metric, setMetric] = useState<HourlyMetric>('temperature');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, hourly.length - 1));
  const activePoint = hourly[safeIndex];

  const chartConfig = useMemo(() => {
    const width = 820;
    const height = 210;
    const padLeft = 42;
    const padRight = 18;
    const padTop = 24;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const values = hourly.map((pt) => {
      if (metric === 'temperature') return formatTempValue(pt.temperature, unit);
      if (metric === 'precipitation') return pt.precipitationProbability;
      if (metric === 'wind') return Number(formatWindSpeed(pt.windSpeed, unit).value);
      return Number(pt.uvIndex.toFixed(1));
    });

    let minVal = Math.min(...values);
    let maxVal = Math.max(...values);

    if (metric === 'precipitation') {
      minVal = 0;
      maxVal = 100;
    } else if (metric === 'uv') {
      minVal = 0;
      maxVal = Math.max(6, Math.ceil(maxVal + 1));
    } else {
      const span = maxVal - minVal;
      const pad = Math.max(2, Math.ceil(span * 0.2));
      minVal = Math.floor(minVal - pad);
      maxVal = Math.ceil(maxVal + pad);
    }

    const range = Math.max(1, maxVal - minVal);
    const coords = values.map((val, i) => {
      const x = padLeft + (hourly.length > 1 ? (i / (hourly.length - 1)) * plotW : plotW / 2);
      const y = padTop + plotH - ((val - minVal) / range) * plotH;
      return { x, y, val };
    });

    // Smooth cubic path
    let linePath = '';
    if (coords.length > 0) {
      linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
      for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[i];
        const p1 = coords[i + 1];
        const cpX = (p0.x + p1.x) / 2;
        linePath += ` C ${cpX.toFixed(1)} ${p0.y.toFixed(1)}, ${cpX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
    }

    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.5, 1].map((t) => {
      const val = Math.round(minVal + t * range);
      const y = padTop + plotH - t * plotH;
      return { val, y };
    });

    return { width, height, padLeft, padRight, padTop, padBottom, plotW, plotH, coords, linePath, areaPath, yTicks };
  }, [hourly, metric, unit]);

  const handlePointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || hourly.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * chartConfig.width;
    const clamped = Math.max(chartConfig.padLeft, Math.min(chartConfig.padLeft + chartConfig.plotW, relX));
    const ratio = (clamped - chartConfig.padLeft) / chartConfig.plotW;
    const idx = Math.round(ratio * (hourly.length - 1));
    setActiveIndex(Math.max(0, Math.min(hourly.length - 1, idx)));
  };

  if (hourly.length === 0) {
    return null;
  }

  const activeCoord = chartConfig.coords[safeIndex];
  const activeWind = activePoint ? formatWindSpeed(activePoint.windSpeed, unit) : { value: '0', unitLabel: 'km/h' };
  const activePrecip = activePoint ? formatPrecipitation(activePoint.precipitation, unit) : { value: '0', unitLabel: 'mm' };

  const strokeColor =
    metric === 'temperature'
      ? accentHex || '#0284c7'
      : metric === 'precipitation'
      ? '#2563eb'
      : metric === 'wind'
      ? '#0d9488'
      : '#d97706';

  const formatYTick = (val: number) => {
    if (metric === 'temperature') return `${val}°`;
    if (metric === 'precipitation') return `${val}%`;
    return `${val}`;
  };

  return (
    <section id="hourly" className="border-t border-slate-200 dark:border-slate-800 pt-7 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            24-Hour Telemetry
          </h2>
          {activePoint && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
              <span className="text-slate-800 dark:text-slate-200 font-medium">
                {safeIndex === 0 ? 'Now' : formatHourLabel(activePoint.time)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{describeWeatherCode(activePoint.weatherCode, activePoint.isDay).label}</span>
              <span aria-hidden="true">·</span>
              <span>Temp {formatTemp(activePoint.temperature, unit)}</span>
              <span aria-hidden="true">·</span>
              <span>
                Precip {activePoint.precipitationProbability}% ({activePrecip.value} {activePrecip.unitLabel})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Wind {activeWind.value} {activeWind.unitLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>UV {activePoint.uvIndex.toFixed(1)}</span>
            </div>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Hourly chart metric"
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start sm:self-auto"
        >
          {METRIC_TABS.map((tab) => {
            const active = metric === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMetric(tab.id)}
                className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hourly-metric-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-white dark:bg-slate-800 shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
        {/* Interactive SVG Spline Graph */}
        <div className="relative w-full">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${chartConfig.width} ${chartConfig.height}`}
            className="w-full h-44 sm:h-52 select-none touch-none cursor-crosshair overflow-visible"
            onMouseMove={(e) => handlePointer(e.clientX)}
            onTouchMove={(e) => {
              if (e.touches[0]) handlePointer(e.touches[0].clientX);
            }}
            onClick={(e) => handlePointer(e.clientX)}
            role="img"
            aria-label={`24-hour ${metric} forecast chart`}
          >
            <defs>
              <linearGradient id={`grad-${metric}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines & Y axis labels */}
            {chartConfig.yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={chartConfig.padLeft}
                  y1={tick.y}
                  x2={chartConfig.width - chartConfig.padRight}
                  y2={tick.y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={chartConfig.padLeft - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono tabular-nums"
                >
                  {formatYTick(tick.val)}
                </text>
              </g>
            ))}

            {/* X-axis 3-hour labels */}
            {chartConfig.coords.map((pt, idx) => {
              if (idx % 3 !== 0 && idx !== chartConfig.coords.length - 1) return null;
              return (
                <text
                  key={idx}
                  x={pt.x}
                  y={chartConfig.height - 8}
                  textAnchor="middle"
                  className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono tabular-nums"
                >
                  {idx === 0 ? 'Now' : formatHourLabel(hourly[idx].time)}
                </text>
              );
            })}

            {/* Precipitation bars when in precipitation mode */}
            {metric === 'precipitation' &&
              chartConfig.coords.map((pt, idx) => {
                const barW = Math.max(6, chartConfig.plotW / hourly.length - 8);
                const barH = chartConfig.padTop + chartConfig.plotH - pt.y;
                return (
                  <rect
                    key={idx}
                    x={pt.x - barW / 2}
                    y={pt.y}
                    width={barW}
                    height={Math.max(0, barH)}
                    rx={2}
                    className={
                      idx === safeIndex
                        ? 'fill-blue-600/45 dark:fill-blue-400/50'
                        : 'fill-blue-500/20 dark:fill-blue-400/20'
                    }
                  />
                );
              })}

            {/* Area & Spline Path */}
            {metric !== 'precipitation' && (
              <>
                <motion.path
                  key={`area-${metric}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.35 }}
                  d={chartConfig.areaPath}
                  fill={`url(#grad-${metric})`}
                />
                <motion.path
                  key={`line-${metric}`}
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  d={chartConfig.linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
            {metric === 'precipitation' && (
              <motion.path
                key="line-precip"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                d={chartConfig.linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Interactive Crosshair & Active Point */}
            {activeCoord && (
              <g>
                <motion.line
                  animate={{ x1: activeCoord.x, x2: activeCoord.x }}
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  y1={chartConfig.padTop - 4}
                  y2={chartConfig.padTop + chartConfig.plotH}
                  className="stroke-slate-400 dark:stroke-slate-500"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <motion.circle
                  animate={{ cx: activeCoord.x, cy: activeCoord.y }}
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  r="5"
                  fill={strokeColor}
                  className="stroke-white dark:stroke-slate-900"
                  strokeWidth="2"
                />
              </g>
            )}
          </svg>
        </div>

        {/* Synchronized Hourly Strip */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 overflow-x-auto">
          <div className="grid grid-flow-col auto-cols-[minmax(62px,1fr)] gap-1.5 min-w-max">
            {hourly.map((pt, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <motion.button
                  key={pt.time}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  whileHover={{ y: -2 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-lg transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span className="text-[11px] font-mono tabular-nums">
                    {idx === 0 ? 'Now' : formatHourLabel(pt.time)}
                  </span>
                  <WeatherIcon code={pt.weatherCode} isDay={pt.isDay} variant={iconStyle} size={20} />
                  <span className="text-sm font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTemp(pt.temperature, unit)}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-sky-600 dark:text-sky-400 h-3.5">
                    {pt.precipitationProbability >= 15 ? `${pt.precipitationProbability}%` : ''}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
