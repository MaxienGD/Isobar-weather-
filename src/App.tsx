import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  LocateFixed,
  Moon,
  MoreVertical,
  RefreshCw,
  Snowflake,
  Sun,
  TreePine,
} from 'lucide-react';
import { AtmosphereGrid } from './components/AtmosphereGrid';
import { BottomNav, BottomNavSection } from './components/BottomNav';
import { ChronosClockHero } from './components/ChronosClockHero';
import { CitySearchBar } from './components/CitySearchBar';
import { FlexBriefingPanel } from './components/FlexBriefingPanel';
import { HourlyChart } from './components/HourlyChart';
import { SevenDayForecast } from './components/SevenDayForecast';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { WeatherCharacterStage } from './components/WeatherCharacterStage';
import {
  DEFAULT_SAVED_LOCATIONS,
  fetchWeatherBundle,
  reverseGeocode,
} from './services/weatherApi';
import {
  ClockStyle,
  IconStyle,
  PalettePreset,
  SavedLocation,
  ThemeMode,
  UnitSystem,
  WeatherBundle,
} from './types/weather';
import { PALETTE_OPTIONS, resolvePaletteTokens } from './utils/palettes';
import { describeWeatherCode, formatTemp } from './utils/weatherCodes';

const STORAGE_KEYS = {
  activeLocation: 'isobar.activeLocation.v1',
  unit: 'isobar.unitSystem.v1',
  theme: 'isobar.themeMode.v1',
  clockStyle: 'isobar.clockStyle.v1',
  iconStyle: 'isobar.iconStyle.v1',
  palette: 'isobar.palette.v2',
};

function loadInitialActiveLocation(): SavedLocation {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.activeLocation);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.id === 'string' && typeof parsed.latitude === 'number') {
        return parsed as SavedLocation;
      }
    }
  } catch {
    // Fallback to default city
  }
  return DEFAULT_SAVED_LOCATIONS[0];
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function loadInitialUnit(): UnitSystem {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.unit);
    if (saved === 'metric' || saved === 'imperial') return saved;
  } catch {
    // ignore
  }
  return 'metric';
}

function loadInitialClockStyle(): ClockStyle {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.clockStyle);
    if (saved === 'digital' || saved === 'analog') return saved;
  } catch {
    // ignore
  }
  return 'digital';
}

function loadInitialIconStyle(): IconStyle {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.iconStyle);
    if (saved === 'duotone' || saved === 'monoline') return saved;
  } catch {
    // ignore
  }
  return 'duotone';
}

function loadInitialPalette(): PalettePreset {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.palette);
    if (
      saved === 'yuletide' ||
      saved === 'auto' ||
      saved === 'ocean' ||
      saved === 'sage' ||
      saved === 'amber' ||
      saved === 'indigo'
    ) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'yuletide';
}

export default function App() {
  const [activeLocation, setActiveLocation] = useState<SavedLocation>(loadInitialActiveLocation);

  const [unit, setUnit] = useState<UnitSystem>(loadInitialUnit);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [clockStyle, setClockStyle] = useState<ClockStyle>(loadInitialClockStyle);
  const [iconStyle, setIconStyle] = useState<IconStyle>(loadInitialIconStyle);
  const [palette, setPalette] = useState<PalettePreset>(loadInitialPalette);

  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState<boolean>(false);
  const [activeBottomSection, setActiveBottomSection] = useState<BottomNavSection>('now');
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const scrollSpyLockUntilRef = useRef<number>(0);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [moreMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      if (Date.now() < scrollSpyLockUntilRef.current) return;
      const atmosphereEl = document.getElementById('atmosphere');
      const hourlyEl = document.getElementById('hourly');
      const threshold = window.innerHeight * 0.45;

      if (atmosphereEl && atmosphereEl.getBoundingClientRect().top <= threshold) {
        setActiveBottomSection('atmosphere');
      } else if (hourlyEl && hourlyEl.getBoundingClientRect().top <= threshold) {
        setActiveBottomSection('forecast');
      } else {
        setActiveBottomSection('now');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.unit, unit);
    } catch {
      // ignore
    }
  }, [unit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.clockStyle, clockStyle);
    } catch {
      // ignore
    }
  }, [clockStyle]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.iconStyle, iconStyle);
    } catch {
      // ignore
    }
  }, [iconStyle]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.palette, palette);
    } catch {
      // ignore
    }
  }, [palette]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeLocation, JSON.stringify(activeLocation));
    } catch {
      // ignore
    }
  }, [activeLocation]);

  const loadActiveWeather = useCallback(
    async (target: SavedLocation, backgroundRefresh = false) => {
      const controller = new AbortController();
      if (backgroundRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const data = await fetchWeatherBundle(target, controller.signal);
        setBundle(data);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError((err as Error).message || 'Unable to load weather observation.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
      return () => controller.abort();
    },
    []
  );

  useEffect(() => {
    loadActiveWeather(activeLocation);
  }, [activeLocation, loadActiveWeather]);

  const handleSelectBottomSection = (section: BottomNavSection) => {
    setActiveBottomSection(section);
    scrollSpyLockUntilRef.current = Date.now() + 700;

    if (section === 'now') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (section === 'forecast') {
      document.getElementById('hourly')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (section === 'atmosphere') {
      document.getElementById('atmosphere')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleUseMyLocation = () => {
    setGeoNotice(null);
    if (!('geolocation' in navigator)) {
      setGeoNotice('Geolocation is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const loc = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          setActiveLocation(loc);
        } catch {
          setGeoNotice('Unable to resolve coordinates for your location.');
        } finally {
          setIsLocating(false);
        }
      },
      (geoErr) => {
        setIsLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setGeoNotice('Location access was denied. Search for any city below instead.');
        } else {
          setGeoNotice('Could not determine device location. Try searching by city name.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  const conditionInfo = bundle
    ? describeWeatherCode(bundle.current.weatherCode, bundle.current.isDay)
    : null;

  const paletteTokens = resolvePaletteTokens(
    palette,
    conditionInfo?.atmosphereTone ?? 'clear',
    bundle?.current.isDay ?? true
  );
  const accentHex = theme === 'dark' ? paletteTokens.accentHexDark : paletteTokens.accentHexLight;
  const softTintBg = theme === 'dark' ? paletteTokens.softBgDark : paletteTokens.softBgLight;
  const rangeFromHex = theme === 'dark' ? paletteTokens.rangeFromDark : paletteTokens.rangeFromLight;
  const rangeToHex = theme === 'dark' ? paletteTokens.rangeToDark : paletteTokens.rangeToLight;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative">
      <SnowfallOverlay />

      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (4 single-line links) — Zone 3 (1 primary CTA) */}
      <header className="sticky top-0 z-30 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-rose-500/45 via-emerald-500/45 to-amber-400/45"
        />
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          <a
            href="#current"
            className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <TreePine className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Isobar</span>
            <Snowflake className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" aria-hidden="true" />
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a
              href="#current"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Current
            </a>
            <a
              href="#hourly"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Hourly
            </a>
            <a
              href="#seven-day"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              7-Day
            </a>
            <a
              href="#atmosphere"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Atmosphere
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <motion.button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocating}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg text-white dark:text-slate-950 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 hover:opacity-90"
              style={{ backgroundColor: accentHex }}
            >
              <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Locating...' : 'Use My Location'}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Workspace Search & 3-Dots More Options Menu */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/40">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col items-start gap-2">
          <CitySearchBar
            externalInputRef={searchInputRef}
            onSelectCity={(loc) => {
              setGeoNotice(null);
              setActiveLocation(loc);
            }}
          />

          <div ref={moreMenuRef} className="relative">
            <motion.button
              type="button"
              onClick={() => setMoreMenuOpen((open) => !open)}
              whileTap={{ scale: 0.96 }}
              aria-expanded={moreMenuOpen}
              aria-haspopup="menu"
              aria-label="More options"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
              <span>More</span>
            </motion.button>

            <AnimatePresence>
            {moreMenuOpen && (
              <motion.div
                role="menu"
                aria-label="Workspace options"
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                style={{ transformOrigin: 'top left' }}
                className="absolute left-0 mt-2 w-[320px] sm:w-[356px] z-40 rounded-xl border border-white/60 dark:border-slate-700/70 ring-1 ring-slate-900/10 dark:ring-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md backdrop-saturate-150 shadow-xl p-4 space-y-4"
              >
                {/* Dynamic Material Palette Selector */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                    Color Palette
                  </span>
                  <div
                    role="group"
                    aria-label="Color palette"
                    className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    {PALETTE_OPTIONS.map((opt) => {
                      const active = palette === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPalette(opt.id)}
                          className={`px-1.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer text-center ${
                            active
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Weather Icon Pack Style */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                    Weather Icons
                  </span>
                  <div
                    role="group"
                    aria-label="Weather icon style"
                    className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => setIconStyle('duotone')}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        iconStyle === 'duotone'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Dual-Tone
                    </button>
                    <button
                      type="button"
                      onClick={() => setIconStyle('monoline')}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        iconStyle === 'monoline'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Line Icons
                    </button>
                  </div>
                </div>

                {/* Units & Appearance Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                      Units
                    </span>
                    <div
                      role="group"
                      aria-label="Measurement units"
                      className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => setUnit('metric')}
                        className={`px-2 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          unit === 'metric'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        °C
                      </button>
                      <button
                        type="button"
                        onClick={() => setUnit('imperial')}
                        className={`px-2 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          unit === 'imperial'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        °F
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                      Theme
                    </span>
                    <div
                      role="group"
                      aria-label="Color theme"
                      className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => setTheme('light')}
                        aria-label="Light theme"
                        className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          theme === 'light'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" />
                        <span>Light</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme('dark')}
                        aria-label="Dark theme"
                        className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          theme === 'dark'
                            ? 'bg-slate-800 text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5" />
                        <span>Dark</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Refresh Action */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      loadActiveWeather(activeLocation, true);
                      setMoreMenuOpen(false);
                    }}
                    disabled={isRefreshing || isLoading}
                    aria-label="Refresh forecast"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>Refresh Forecast</span>
                  </button>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Main Chronus Flex Observatory */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {geoNotice && (
          <div className="mb-5 px-4 py-2.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-4">
            <span>{geoNotice}</span>
            <button
              type="button"
              onClick={() => setGeoNotice(null)}
              className="text-amber-700 dark:text-amber-400 hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Viewport: Promenade -> Clock Hero -> 24h Briefing -> Hourly -> 7-Day -> Atmosphere */}
        <div className="w-full space-y-8">
          {error ? (
            <div className="p-8 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-center space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Weather Observation Unavailable
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {error}
              </p>
              <button
                type="button"
                onClick={() => loadActiveWeather(activeLocation)}
                className="px-4 py-2 text-xs font-medium rounded-lg text-white dark:text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
                style={{ backgroundColor: accentHex }}
              >
                Retry Observation
              </button>
            </div>
          ) : isLoading || !bundle || !conditionInfo ? (
            <div className="space-y-8 animate-pulse">
              <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="h-7 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-4 w-64 rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                  <div className="h-9 w-28 rounded-lg bg-slate-100 dark:bg-slate-800" />
                </div>
                <div className="h-20 w-56 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="grid grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
              <div className="h-64 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800" />
            </div>
          ) : (
            <>
              <WeatherCharacterStage
                weatherCode={bundle.current.weatherCode}
                isDay={bundle.current.isDay}
                temperatureC={bundle.current.temperature}
                windSpeedKmh={bundle.current.windSpeed}
                locationName={activeLocation.name}
                unit={unit}
              />

              <ChronosClockHero
                location={activeLocation}
                bundle={bundle}
                unit={unit}
                clockStyle={clockStyle}
                iconStyle={iconStyle}
                accentHex={accentHex}
                softTintBg={softTintBg}
                onChangeClockStyle={setClockStyle}
              />

              <FlexBriefingPanel bundle={bundle} unit={unit} />

              <HourlyChart
                hourly={bundle.hourly}
                unit={unit}
                iconStyle={iconStyle}
                accentHex={accentHex}
              />

              <SevenDayForecast
                daily={bundle.daily}
                unit={unit}
                iconStyle={iconStyle}
                rangeFromHex={rangeFromHex}
                rangeToHex={rangeToHex}
              />

              <AtmosphereGrid bundle={bundle} unit={unit} />
            </>
          )}
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 mt-12 pb-24 sm:pb-28">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Isobar Weather Observatory</span>
          <span>Live meteorological & air quality data via Open-Meteo</span>
        </div>
      </footer>

      <BottomNav
        activeSection={activeBottomSection}
        currentTempLabel={bundle ? formatTemp(bundle.current.temperature, unit) : undefined}
        isDay={bundle?.current.isDay ?? true}
        accentHex={accentHex}
        softTintBg={softTintBg}
        onSelect={handleSelectBottomSection}
      />
    </div>
    </MotionConfig>
  );
}
