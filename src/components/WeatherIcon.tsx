import React from 'react';
import { motion } from 'motion/react';
import { IconStyle } from '../types/weather';
import { describeWeatherCode, WeatherIconKind } from '../utils/weatherCodes';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  size?: number;
  variant?: IconStyle;
  animated?: boolean;
  className?: string;
}

export const WeatherIcon: React.FC<WeatherIconProps> = ({
  code,
  isDay = true,
  size = 24,
  variant = 'duotone',
  animated = true,
  className = '',
}) => {
  const { icon } = describeWeatherCode(code, isDay);
  return renderIconSvg(icon, size, variant, animated, className);
};

function renderIconSvg(
  kind: WeatherIconKind,
  size: number,
  variant: IconStyle,
  animated: boolean,
  className: string
) {
  const isMono = variant === 'monoline';
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className,
    'aria-hidden': true as const,
  };

  const sunFill = isMono ? 'fill-none' : 'fill-amber-400/25';
  const sunStroke = isMono ? 'stroke-slate-700 dark:stroke-slate-200' : 'stroke-amber-500 dark:stroke-amber-400';
  const moonFill = isMono ? 'fill-none' : 'fill-sky-400/20';
  const moonStroke = isMono ? 'stroke-slate-700 dark:stroke-slate-200' : 'stroke-sky-600 dark:stroke-sky-300';
  const cloudFill = isMono ? 'fill-none' : 'fill-slate-200/80 dark:fill-slate-700/80';
  const cloudStroke = 'stroke-slate-600 dark:stroke-slate-300';
  const rainStroke = isMono ? 'stroke-slate-700 dark:stroke-slate-200' : 'stroke-sky-600 dark:stroke-sky-400';

  switch (kind) {
    case 'clear-day':
      return (
        <svg {...common}>
          <motion.circle
            cx="16"
            cy="16"
            r="6"
            className={`${sunFill} ${sunStroke}`}
            strokeWidth="1.75"
            animate={animated ? { scale: [1, 1.07, 1] } : undefined}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '16px 16px' }}
          />
          <motion.g
            className={sunStroke}
            strokeWidth="1.75"
            strokeLinecap="round"
            animate={animated ? { rotate: 360 } : undefined}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '16px 16px' }}
          >
            <line x1="16" y1="3.5" x2="16" y2="6.5" />
            <line x1="16" y1="25.5" x2="16" y2="28.5" />
            <line x1="3.5" y1="16" x2="6.5" y2="16" />
            <line x1="25.5" y1="16" x2="28.5" y2="16" />
            <line x1="7.16" y1="7.16" x2="9.28" y2="9.28" />
            <line x1="22.72" y1="22.72" x2="24.84" y2="24.84" />
            <line x1="24.84" y1="7.16" x2="22.72" y2="9.28" />
            <line x1="9.28" y1="22.72" x2="7.16" y2="24.84" />
          </motion.g>
        </svg>
      );

    case 'clear-night':
      return (
        <svg {...common}>
          <motion.path
            d="M21.5 18.8A7.5 7.5 0 0 1 13.2 7.5a7.5 7.5 0 1 0 10.3 10.3c-.65.45-1.32.78-2 1Z"
            className={`${moonFill} ${moonStroke}`}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={animated ? { rotate: [-4, 4, -4] } : undefined}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '16px 16px' }}
          />
          <motion.circle
            cx="22.5"
            cy="8.5"
            r="1"
            className={isMono ? 'fill-slate-600 dark:fill-slate-300' : 'fill-sky-500 dark:fill-sky-300'}
            animate={animated ? { opacity: [0.35, 1, 0.35], scale: [0.85, 1.25, 0.85] } : undefined}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '22.5px 8.5px' }}
          />
          <motion.circle
            cx="25.5"
            cy="13"
            r="0.75"
            className={isMono ? 'fill-slate-500 dark:fill-slate-400' : 'fill-sky-500/70 dark:fill-sky-300/70'}
            animate={animated ? { opacity: [1, 0.3, 1], scale: [1.1, 0.8, 1.1] } : undefined}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
            style={{ transformOrigin: '25.5px 13px' }}
          />
        </svg>
      );

    case 'partly-cloudy-day':
      return (
        <svg {...common}>
          <motion.g
            animate={animated ? { rotate: 360 } : undefined}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '12px 11.5px' }}
          >
            <circle cx="12" cy="11.5" r="4.5" className={`${sunFill} ${sunStroke}`} strokeWidth="1.6" />
            <g className={sunStroke} strokeWidth="1.6" strokeLinecap="round">
              <line x1="12" y1="3.5" x2="12" y2="5" />
              <line x1="4" y1="11.5" x2="5.5" y2="11.5" />
              <line x1="6.3" y1="5.8" x2="7.4" y2="6.9" />
              <line x1="17.7" y1="5.8" x2="16.6" y2="6.9" />
            </g>
          </motion.g>
          <motion.path
            d="M11 23.5h12.5a4 4 0 0 0 .4-7.98 5.5 5.5 0 0 0-10.7-1.22A4.5 4.5 0 0 0 11 23.5Z"
            className={`${cloudFill} ${cloudStroke}`}
            strokeWidth="1.75"
            strokeLinejoin="round"
            animate={animated ? { x: [-1, 1.2, -1] } : undefined}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      );

    case 'partly-cloudy-night':
      return (
        <svg {...common}>
          <motion.path
            d="M14.2 12.6a4.8 4.8 0 0 1-4.8-6.4 4.8 4.8 0 1 0 6.6 6.6c-.58-.13-1.2-.2-1.8-.2Z"
            className={`${moonFill} ${moonStroke}`}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={animated ? { rotate: [-3, 3, -3] } : undefined}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '12px 10px' }}
          />
          <motion.path
            d="M10.5 23.5h13a4 4 0 0 0 .4-7.98 5.5 5.5 0 0 0-10.7-1.22 4.5 4.5 0 0 0-2.7 9.2Z"
            className={`${cloudFill} ${cloudStroke}`}
            strokeWidth="1.75"
            strokeLinejoin="round"
            animate={animated ? { x: [-1, 1.2, -1] } : undefined}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      );

    case 'overcast':
      return (
        <svg {...common}>
          <motion.path
            d="M9 22.5h14.5a4.25 4.25 0 0 0 .4-8.48 5.8 5.8 0 0 0-11.2-1.28A4.75 4.75 0 0 0 9 22.5Z"
            className={`${cloudFill} ${cloudStroke}`}
            strokeWidth="1.75"
            strokeLinejoin="round"
            animate={animated ? { x: [-1.4, 1.4, -1.4] } : undefined}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      );

    case 'fog':
      return (
        <svg {...common}>
          <path
            d="M9 17.5h14a3.5 3.5 0 0 0 .35-6.98 4.8 4.8 0 0 0-9.3-1.05A3.9 3.9 0 0 0 9 17.5Z"
            className={`${cloudFill} stroke-slate-500 dark:stroke-slate-400`}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <g className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="1.75" strokeLinecap="round">
            <motion.line
              x1="6.5"
              y1="21"
              x2="25.5"
              y2="21"
              animate={animated ? { x: [-1.5, 1.5, -1.5] } : undefined}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.line
              x1="9"
              y1="24.8"
              x2="23"
              y2="24.8"
              animate={animated ? { x: [1.5, -1.5, 1.5] } : undefined}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </g>
        </svg>
      );

    case 'drizzle':
      return (
        <svg {...common}>
          <path
            d="M9 18.5h14a3.8 3.8 0 0 0 .35-7.58 5.2 5.2 0 0 0-10-1.15A4.2 4.2 0 0 0 9 18.5Z"
            className={`${cloudFill} ${cloudStroke}`}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <g className={rainStroke} strokeWidth="1.75" strokeLinecap="round">
            {[11.5, 16.5, 21.5].map((x, idx) => (
              <motion.line
                key={x}
                x1={x}
                y1="21.5"
                x2={x - 1}
                y2="24"
                animate={animated ? { y: [-1, 3.5], opacity: [0.2, 1, 0] } : undefined}
                transition={{ duration: 1.1, repeat: Infinity, delay: idx * 0.3, ease: 'linear' }}
              />
            ))}
          </g>
        </svg>
      );

    case 'rain':
      return (
        <svg {...common}>
          <path
            d="M9 18.5h14a3.8 3.8 0 0 0 .35-7.58 5.2 5.2 0 0 0-10-1.15A4.2 4.2 0 0 0 9 18.5Z"
            className={`${cloudFill} ${cloudStroke}`}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <g className={rainStroke} strokeWidth="1.8" strokeLinecap="round">
            {[11.5, 16.5, 21.5].map((x, idx) => (
              <motion.line
                key={x}
                x1={x}
                y1="20.5"
                x2={x - 2}
                y2="25.5"
                animate={animated ? { y: [-1, 4], x: [0, -1], opacity: [0.15, 1, 0] } : undefined}
                transition={{ duration: 0.85, repeat: Infinity, delay: idx * 0.22, ease: 'linear' }}
              />
            ))}
          </g>
        </svg>
      );

    case 'heavy-rain':
      return (
        <svg {...common}>
          <path
            d="M8.5 18h14.5a3.8 3.8 0 0 0 .35-7.58 5.2 5.2 0 0 0-10-1.15A4.2 4.2 0 0 0 8.5 18Z"
            className={`${isMono ? 'fill-none' : 'fill-slate-400/50 dark:fill-slate-700'} stroke-slate-700 dark:stroke-slate-200`}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <g className={rainStroke} strokeWidth="1.85" strokeLinecap="round">
            {[10, 14.5, 19, 23.5].map((x, idx) => (
              <motion.line
                key={x}
                x1={x}
                y1="20"
                x2={x - 2.2}
                y2="25.5"
                animate={animated ? { y: [-1, 4.5], x: [0, -1.2], opacity: [0.2, 1, 0] } : undefined}
                transition={{ duration: 0.65, repeat: Infinity, delay: idx * 0.16, ease: 'linear' }}
              />
            ))}
          </g>
        </svg>
      );

    case 'snow':
      return (
        <svg {...common}>
          <path
            d="M9 18.5h14a3.8 3.8 0 0 0 .35-7.58 5.2 5.2 0 0 0-10-1.15A4.2 4.2 0 0 0 9 18.5Z"
            className={`${cloudFill} ${cloudStroke}`}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <g className={isMono ? 'fill-slate-600 dark:fill-slate-300' : 'fill-sky-500 dark:fill-sky-300'}>
            {[
              { cx: 11, cy: 22, d: 0 },
              { cx: 16, cy: 23.5, d: 0.45 },
              { cx: 21, cy: 22, d: 0.9 },
            ].map((f, idx) => (
              <motion.circle
                key={idx}
                cx={f.cx}
                cy={f.cy}
                r="1.25"
                animate={animated ? { y: [0, 4], x: [-1, 1, -1], opacity: [0.3, 1, 0] } : undefined}
                transition={{ duration: 1.8, repeat: Infinity, delay: f.d, ease: 'easeInOut' }}
              />
            ))}
          </g>
        </svg>
      );

    case 'sleet':
      return (
        <svg {...common}>
          <path
            d="M9 18.5h14a3.8 3.8 0 0 0 .35-7.58 5.2 5.2 0 0 0-10-1.15A4.2 4.2 0 0 0 9 18.5Z"
            className={`${cloudFill} ${cloudStroke}`}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <motion.line
            x1="11.5"
            y1="21"
            x2="10"
            y2="25"
            className={rainStroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            animate={animated ? { y: [-1, 3.5], opacity: [0.2, 1, 0] } : undefined}
            transition={{ duration: 0.95, repeat: Infinity, ease: 'linear' }}
          />
          <motion.circle
            cx="16"
            cy="22.5"
            r="1.2"
            className={isMono ? 'fill-slate-600 dark:fill-slate-300' : 'fill-sky-500 dark:fill-sky-300'}
            animate={animated ? { y: [0, 4], opacity: [0.3, 1, 0] } : undefined}
            transition={{ duration: 1.4, repeat: Infinity, delay: 0.3, ease: 'easeInOut' }}
          />
          <motion.line
            x1="21"
            y1="21"
            x2="19.5"
            y2="25"
            className={rainStroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            animate={animated ? { y: [-1, 3.5], opacity: [0.2, 1, 0] } : undefined}
            transition={{ duration: 0.95, repeat: Infinity, delay: 0.45, ease: 'linear' }}
          />
        </svg>
      );

    case 'thunderstorm':
      return (
        <svg {...common}>
          <path
            d="M9 18h14a3.8 3.8 0 0 0 .35-7.58 5.2 5.2 0 0 0-10-1.15A4.2 4.2 0 0 0 9 18Z"
            className={`${isMono ? 'fill-none' : 'fill-slate-400/50 dark:fill-slate-700'} stroke-slate-700 dark:stroke-slate-200`}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <motion.path
            d="M16.8 18.2 13.8 23h3.2l-1.5 4.8 4.7-6h-3.1l1.4-3.6h-1.7Z"
            className={isMono ? 'fill-none stroke-slate-700 dark:stroke-slate-200' : 'fill-amber-400 stroke-amber-500 dark:stroke-amber-300'}
            strokeWidth="1.2"
            strokeLinejoin="round"
            animate={animated ? { opacity: [1, 0.35, 1, 0.25, 1] } : undefined}
            transition={{ duration: 2.6, repeat: Infinity, times: [0, 0.08, 0.14, 0.2, 0.3] }}
          />
        </svg>
      );
  }
}
