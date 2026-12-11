import { UnitSystem } from '../types/weather';

export type WeatherIconKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'heavy-rain'
  | 'snow'
  | 'sleet'
  | 'thunderstorm';

export interface WeatherCodeInfo {
  label: string;
  shortLabel: string;
  icon: WeatherIconKind;
  atmosphereTone: 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog';
}

export function describeWeatherCode(code: number, isDay = true): WeatherCodeInfo {
  switch (code) {
    case 0:
      return {
        label: isDay ? 'Clear sky' : 'Clear night',
        shortLabel: 'Clear',
        icon: isDay ? 'clear-day' : 'clear-night',
        atmosphereTone: 'clear',
      };
    case 1:
      return {
        label: isDay ? 'Mainly clear' : 'Mostly clear',
        shortLabel: 'Mostly clear',
        icon: isDay ? 'clear-day' : 'clear-night',
        atmosphereTone: 'clear',
      };
    case 2:
      return {
        label: 'Partly cloudy',
        shortLabel: 'Partly cloudy',
        icon: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
        atmosphereTone: 'cloudy',
      };
    case 3:
      return {
        label: 'Overcast',
        shortLabel: 'Overcast',
        icon: 'overcast',
        atmosphereTone: 'cloudy',
      };
    case 45:
    case 48:
      return {
        label: code === 48 ? 'Rime fog' : 'Fog',
        shortLabel: 'Fog',
        icon: 'fog',
        atmosphereTone: 'fog',
      };
    case 51:
    case 53:
    case 55:
      return {
        label: code === 55 ? 'Dense drizzle' : code === 53 ? 'Moderate drizzle' : 'Light drizzle',
        shortLabel: 'Drizzle',
        icon: 'drizzle',
        atmosphereTone: 'rain',
      };
    case 56:
    case 57:
      return {
        label: 'Freezing drizzle',
        shortLabel: 'Freezing drizzle',
        icon: 'sleet',
        atmosphereTone: 'snow',
      };
    case 61:
    case 63:
      return {
        label: code === 63 ? 'Moderate rain' : 'Light rain',
        shortLabel: 'Rain',
        icon: 'rain',
        atmosphereTone: 'rain',
      };
    case 65:
      return {
        label: 'Heavy rain',
        shortLabel: 'Heavy rain',
        icon: 'heavy-rain',
        atmosphereTone: 'rain',
      };
    case 66:
    case 67:
      return {
        label: 'Freezing rain',
        shortLabel: 'Freezing rain',
        icon: 'sleet',
        atmosphereTone: 'snow',
      };
    case 71:
    case 73:
    case 75:
      return {
        label: code === 75 ? 'Heavy snowfall' : code === 73 ? 'Moderate snow' : 'Light snow',
        shortLabel: 'Snow',
        icon: 'snow',
        atmosphereTone: 'snow',
      };
    case 77:
      return {
        label: 'Snow grains',
        shortLabel: 'Snow grains',
        icon: 'snow',
        atmosphereTone: 'snow',
      };
    case 80:
    case 81:
    case 82:
      return {
        label: code === 82 ? 'Violent showers' : code === 81 ? 'Moderate showers' : 'Rain showers',
        shortLabel: 'Showers',
        icon: code === 82 ? 'heavy-rain' : 'rain',
        atmosphereTone: 'rain',
      };
    case 85:
    case 86:
      return {
        label: 'Snow showers',
        shortLabel: 'Snow showers',
        icon: 'snow',
        atmosphereTone: 'snow',
      };
    case 95:
      return {
        label: 'Thunderstorm',
        shortLabel: 'Thunderstorm',
        icon: 'thunderstorm',
        atmosphereTone: 'storm',
      };
    case 96:
    case 99:
      return {
        label: 'Thunderstorm with hail',
        shortLabel: 'Hail storm',
        icon: 'thunderstorm',
        atmosphereTone: 'storm',
      };
    default:
      return {
        label: 'Variable clouds',
        shortLabel: 'Cloudy',
        icon: 'overcast',
        atmosphereTone: 'cloudy',
      };
  }
}

export function formatTempValue(celsius: number, unit: UnitSystem): number {
  if (unit === 'imperial') {
    return Math.round((celsius * 9) / 5 + 32);
  }
  return Math.round(celsius);
}

export function formatTemp(celsius: number, unit: UnitSystem): string {
  return `${formatTempValue(celsius, unit)}°`;
}

export function formatWindSpeed(kmh: number, unit: UnitSystem): { value: string; unitLabel: string } {
  if (unit === 'imperial') {
    return {
      value: Math.round(kmh * 0.621371).toString(),
      unitLabel: 'mph',
    };
  }
  return {
    value: Math.round(kmh).toString(),
    unitLabel: 'km/h',
  };
}

export function formatPressure(hpa: number, unit: UnitSystem): { value: string; unitLabel: string } {
  if (unit === 'imperial') {
    return {
      value: (hpa * 0.029529983).toFixed(2),
      unitLabel: 'inHg',
    };
  }
  return {
    value: Math.round(hpa).toString(),
    unitLabel: 'hPa',
  };
}

export function formatPrecipitation(mm: number, unit: UnitSystem): { value: string; unitLabel: string } {
  if (unit === 'imperial') {
    const inches = mm * 0.0393701;
    return {
      value: inches < 0.05 && mm > 0 ? '<0.05' : inches.toFixed(2),
      unitLabel: 'in',
    };
  }
  return {
    value: mm < 0.1 && mm > 0 ? '<0.1' : mm.toFixed(1),
    unitLabel: 'mm',
  };
}

export function formatVisibility(meters: number, unit: UnitSystem): { value: string; unitLabel: string } {
  if (unit === 'imperial') {
    const miles = meters / 1609.344;
    return {
      value: miles >= 10 ? Math.round(miles).toString() : miles.toFixed(1),
      unitLabel: 'mi',
    };
  }
  const km = meters / 1000;
  return {
    value: km >= 10 ? Math.round(km).toString() : km.toFixed(1),
    unitLabel: 'km',
  };
}

export function computeDewPointC(tempC: number, humidityPct: number): number {
  const a = 17.625;
  const b = 243.04;
  const rh = Math.max(1, Math.min(100, humidityPct));
  const alpha = Math.log(rh / 100) + (a * tempC) / (b + tempC);
  return (b * alpha) / (a - alpha);
}

export function describeHumidityComfort(dewPointC: number): string {
  if (dewPointC < 5) return 'Crisp & dry';
  if (dewPointC < 13) return 'Comfortable';
  if (dewPointC < 18) return 'Noticeably humid';
  if (dewPointC < 22) return 'Muggy';
  return 'Oppressive';
}

export function degreesToCompass(degrees: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const normalized = ((degrees % 360) + 360) % 360;
  return dirs[Math.round(normalized / 22.5) % 16];
}

export function describeAqi(aqi: number | null): { label: string; toneClass: string; barColor: string; description: string } {
  if (aqi === null) {
    return {
      label: 'Unavailable',
      toneClass: 'text-slate-500 dark:text-slate-400',
      barColor: 'bg-slate-400',
      description: 'Sensor data unavailable for this station',
    };
  }
  if (aqi <= 50) {
    return {
      label: 'Good',
      toneClass: 'text-emerald-700 dark:text-emerald-400',
      barColor: 'bg-emerald-500',
      description: 'Clean air with minimal health impact',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      toneClass: 'text-amber-700 dark:text-amber-400',
      barColor: 'bg-amber-500',
      description: 'Acceptable; sensitive groups should monitor',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive Groups',
      toneClass: 'text-orange-700 dark:text-orange-400',
      barColor: 'bg-orange-500',
      description: 'Limit prolonged outdoor exertion if sensitive',
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      toneClass: 'text-rose-700 dark:text-rose-400',
      barColor: 'bg-rose-500',
      description: 'Reduce prolonged outdoor activity',
    };
  }
  return {
    label: 'Very Unhealthy',
    toneClass: 'text-rose-800 dark:text-rose-300',
    barColor: 'bg-rose-700',
    description: 'Avoid outdoor physical exertion',
  };
}

export function describeUvIndex(uv: number): { label: string; toneClass: string; advice: string } {
  if (uv < 3) {
    return {
      label: 'Low',
      toneClass: 'text-emerald-700 dark:text-emerald-400',
      advice: 'Minimal solar protection required',
    };
  }
  if (uv < 6) {
    return {
      label: 'Moderate',
      toneClass: 'text-amber-700 dark:text-amber-400',
      advice: 'Sunglasses and SPF 30+ recommended at midday',
    };
  }
  if (uv < 8) {
    return {
      label: 'High',
      toneClass: 'text-orange-700 dark:text-orange-400',
      advice: 'Seek shade between 10:00 and 16:00',
    };
  }
  if (uv < 11) {
    return {
      label: 'Very High',
      toneClass: 'text-rose-700 dark:text-rose-400',
      advice: 'Protective clothing and SPF 50+ essential',
    };
  }
  return {
    label: 'Extreme',
    toneClass: 'text-rose-800 dark:text-rose-300',
    advice: 'Avoid direct sun exposure during peak hours',
  };
}

export function formatHourLabel(isoTime: string): string {
  // Open-Meteo returns local ISO timestamp like "2026-12-09T17:00"
  const timePart = isoTime.split('T')[1];
  if (!timePart) return isoTime;
  return timePart.slice(0, 5);
}

export function formatDayLabel(isoDate: string, index: number): { dayName: string; dateShort: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dateShort = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  if (index === 0) {
    return { dayName: 'Today', dateShort };
  }
  if (index === 1) {
    return { dayName: 'Tomorrow', dateShort };
  }
  const dayName = dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  return { dayName, dateShort };
}

export function formatDaylightDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.round((seconds % 3600) / 60);
  return `${hours}h ${mins.toString().padStart(2, '0')}m`;
}

export function formatCoords(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${latDir} ${Math.abs(lon).toFixed(2)}°${lonDir}`;
}

export function getLocalStationClock(utcOffsetSeconds: number): string {
  const nowUtcMs = Date.now();
  const localDate = new Date(nowUtcMs + utcOffsetSeconds * 1000);
  const hh = localDate.getUTCHours().toString().padStart(2, '0');
  const mm = localDate.getUTCMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getLocalStationDateTimeLabel(utcOffsetSeconds: number, tzAbbrev: string): string {
  const nowUtcMs = Date.now();
  const localDate = new Date(nowUtcMs + utcOffsetSeconds * 1000);
  const weekday = localDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const monthDay = localDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const hh = localDate.getUTCHours().toString().padStart(2, '0');
  const mm = localDate.getUTCMinutes().toString().padStart(2, '0');
  return `${weekday}, ${monthDay} · ${hh}:${mm} ${tzAbbrev}`;
}
