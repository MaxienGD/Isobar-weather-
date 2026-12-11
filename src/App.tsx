import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  LocateFixed,
  Moon,
  MoreVertical,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { AtmosphereGrid } from './components/AtmosphereGrid';
import { BottomNav, BottomNavSection } from './components/BottomNav';
import { ChronosClockHero } from './components/ChronosClockHero';
import { CitySearchBar } from './components/CitySearchBar';
import { FlexBriefingPanel } from './components/FlexBriefingPanel';
import { HourlyChart } from './components/HourlyChart';
import { SavedLocationsRail } from './components/SavedLocationsRail';
import { SevenDayForecast } from './components/SevenDayForecast';
import { WeatherCharacterStage } from './components/WeatherCharacterStage';
import {
  DEFAULT_SAVED_LOCATIONS,
  fetchStationSummaries,
  fetchWeatherBundle,
  reverseGeocode,
} from './services/weatherApi';
import {
  AgendaItem,
  ClockStyle,
  IconStyle,
  PalettePreset,
  SavedLocation,
  StationSummary,
  ThemeMode,
  UnitSystem,
  WeatherBundle,
} from './types/weather';
import { PALETTE_OPTIONS, resolvePaletteTokens } from './utils/palettes';
import { describeWeatherCode } from './utils/weatherCodes';

const STORAGE_KEYS = {
  locations: 'isobar.savedLocations.v1',
  activeId: 'isobar.activeLocationId.v1',
  unit: 'isobar.unitSystem.v1',
  theme: 'isobar.themeMode.v1',
  clockStyle: 'isobar.clockStyle.v1',
  iconStyle: 'isobar.iconStyle.v1',
  palette: 'isobar.palette.v1',
  agenda: 'isobar.agenda.v1',
};

const DEFAULT_AGENDA: AgendaItem[] = [
  { id: '1', text: 'Check morning forecast & UV window', time: '08:30', done: false },
  { id: '2', text: 'Evening walk before sunset', time: '17:00', done: false },
];

function loadInitialLocations(): SavedLocation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.locations);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_SAVED_LOCATIONS;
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
  return 'auto';
}

function loadInitialAgenda(): AgendaItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.agenda);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_AGENDA;
}

export default function App() {
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>(loadInitialLocations);
  const [activeLocation, setActiveLocation] = useState<SavedLocation>(() => {
    const initial = loadInitialLocations();
    try {
      const savedActiveId = localStorage.getItem(STORAGE_KEYS.activeId);
      const found = initial.find((l) => l.id === savedActiveId);
      if (found) return found;
    } catch {
      // ignore
    }
    return initial[0];
  });

  const [unit, setUnit] = useState<UnitSystem>(loadInitialUnit);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [clockStyle, setClockStyle] = useState<ClockStyle>(loadInitialClockStyle);
  const [iconStyle, setIconStyle] = useState<IconStyle>(loadInitialIconStyle);
  const [palette, setPalette] = useState<PalettePreset>(loadInitialPalette);
  const [agenda, setAgenda] = useState<AgendaItem[]>(loadInitialAgenda);

  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [summaries, setSummaries] = useState<Record<string, StationSummary>>({});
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
      const stationsEl = document.getElementById('stations');
      const hourlyEl = document.getElementById('hourly');
      const threshold = window.innerHeight * 0.42;

      if (
        stationsEl &&
        stationsEl.offsetTop > 300 &&
        stationsEl.getBoundingClientRect().top <= threshold
      ) {
        setActiveBottomSection('stations');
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
      localStorage.setItem(STORAGE_KEYS.agenda, JSON.stringify(agenda));
    } catch {
      // ignore
    }
  }, [agenda]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.locations, JSON.stringify(savedLocations));
    } catch {
      // ignore
    }
  }, [savedLocations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeId, activeLocation.id);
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
        setSummaries((prev) => ({
          ...prev,
          [target.id]: {
            locationId: target.id,
            temperature: data.current.temperature,
            apparentTemperature: data.current.apparentTemperature,
            humidity: data.current.humidity,
            windSpeed: data.current.windSpeed,
            tempMax: data.daily[0]?.temperatureMax,
            tempMin: data.daily[0]?.temperatureMin,
            weatherCode: data.current.weatherCode,
            isDay: data.current.isDay,
            time: data.current.time,
            timezone: data.timezone,
            utcOffsetSeconds: data.utcOffsetSeconds,
          },
        }));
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

  useEffect(() => {
    if (savedLocations.length === 0) return;
    const controller = new AbortController();
    fetchStationSummaries(savedLocations, controller.signal)
      .then((map) => {
        setSummaries((prev) => ({ ...prev, ...map }));
      })
      .catch(() => {
        // Non-fatal
      });
    return () => controller.abort();
  }, [savedLocations]);

  const isCurrentSaved = savedLocations.some((l) => l.id === activeLocation.id);

  const toggleSaveActive = () => {
    if (isCurrentSaved) {
      if (savedLocations.length <= 1) return;
      setSavedLocations((prev) => prev.filter((l) => l.id !== activeLocation.id));
    } else {
      setSavedLocations((prev) => [activeLocation, ...prev]);
    }
  };

  const handleRemoveSaved = (id: string) => {
    setSavedLocations((prev) => {
      const next = prev.filter((l) => l.id !== id);
      if (id === activeLocation.id && next.length > 0) {
        setActiveLocation(next[0]);
      }
      return next;
    });
  };

  const handleMoveSavedToTop = (id: string) => {
    setSavedLocations((prev) => {
      const target = prev.find((l) => l.id === id);
      if (!target) return prev;
      return [target, ...prev.filter((l) => l.id !== id)];
    });
  };

  const handleFocusSearch = () => {
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 180);
  };

  const handleSelectBottomSection = (section: BottomNavSection) => {
    setActiveBottomSection(section);
    scrollSpyLockUntilRef.current = Date.now() + 700;

    if (section === 'now') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (section === 'forecast') {
      document.getElementById('hourly')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (section === 'stations') {
      document.getElementById('stations')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
          setSavedLocations((prev) =>
            prev.some((item) => item.id === loc.id) ? prev : [loc, ...prev]
          );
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

  const handleAddAgenda = (text: string, time?: string) => {
    setAgenda((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text, time, done: false },
    ]);
  };

  const handleToggleAgenda = (id: string) => {
    setAgenda((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  const handleRemoveAgenda = (id: string) => {
    setAgenda((prev) => prev.filter((item) => item.id !== id));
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
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (4 single-line links) — Zone 3 (1 primary CTA) */}
      <header className="sticky top-0 z-30 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          <a
            href="#current"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Isobar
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
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocating}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg text-white dark:text-slate-950 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 hover:opacity-90"
              style={{ backgroundColor: accentHex }}
            >
              <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Locating...' : 'Use My Location'}</span>
            </button>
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
                className="absolute left-0 mt-2 w-[310px] sm:w-[340px] z-40 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-4 space-y-4"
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

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Rail on Desktop / Below on Mobile: World Clocks & Saved Stations */}
          <div className="w-full lg:w-72 xl:w-80 shrink-0 order-2 lg:order-1">
            <SavedLocationsRail
              locations={savedLocations}
              activeLocationId={activeLocation.id}
              summaries={summaries}
              unit={unit}
              iconStyle={iconStyle}
              accentHex={accentHex}
              softTintBg={softTintBg}
              onSelect={(loc) => {
                setGeoNotice(null);
                setActiveLocation(loc);
              }}
              onRemove={handleRemoveSaved}
              onMoveToTop={handleMoveSavedToTop}
              onAddStationClick={handleFocusSearch}
            />
          </div>

          {/* Main Flex Viewport: Promenade -> Clock Hero -> Briefing & Agenda -> Hourly -> 7-Day -> Atmosphere */}
          <div className="flex-1 min-w-0 w-full space-y-8 order-1 lg:order-2">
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
                  isSaved={isCurrentSaved}
                  canUnsave={savedLocations.length > 1}
                  onToggleSave={toggleSaveActive}
                  onChangeClockStyle={setClockStyle}
                />

                <FlexBriefingPanel
                  bundle={bundle}
                  unit={unit}
                  accentHex={accentHex}
                  agenda={agenda}
                  onAddAgenda={handleAddAgenda}
                  onToggleAgenda={handleToggleAgenda}
                  onRemoveAgenda={handleRemoveAgenda}
                />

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
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 mt-12 pb-20 sm:pb-24">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Isobar Weather Observatory</span>
          <span>Live meteorological & air quality data via Open-Meteo</span>
        </div>
      </footer>

      <BottomNav
        activeSection={activeBottomSection}
        stationCount={savedLocations.length}
        accentHex={accentHex}
        softTintBg={softTintBg}
        onSelect={handleSelectBottomSection}
      />
    </div>
    </MotionConfig>
  );
}
