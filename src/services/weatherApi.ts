import {
  AirQualityData,
  DailyForecast,
  GeocodingResult,
  HourlyPoint,
  SavedLocation,
  StationSummary,
  WeatherBundle,
} from '../types/weather';

const FORECAST_BASE = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const AIR_QUALITY_BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const REVERSE_GEOCODE_BASE = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

export const DEFAULT_SAVED_LOCATIONS: SavedLocation[] = [
  {
    id: '37.7749,-122.4194',
    name: 'San Francisco',
    admin1: 'California',
    country: 'United States',
    latitude: 37.7749,
    longitude: -122.4194,
    elevation: 16,
  },
  {
    id: '35.6895,139.6917',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    latitude: 35.6895,
    longitude: 139.6917,
    elevation: 40,
  },
  {
    id: '51.5085,-0.1257',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    latitude: 51.5085,
    longitude: -0.1257,
    elevation: 25,
  },
  {
    id: '64.1355,-21.8954',
    name: 'Reykjavik',
    admin1: 'Capital Region',
    country: 'Iceland',
    latitude: 64.1355,
    longitude: -21.8954,
    elevation: 14,
  },
  {
    id: '1.2897,103.8501',
    name: 'Singapore',
    country: 'Singapore',
    latitude: 1.2897,
    longitude: 103.8501,
    elevation: 15,
  },
];

export function makeLocationId(lat: number, lon: number): string {
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<GeocodingResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = new URL(GEOCODING_BASE);
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '8');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) {
    throw new Error(`City search failed (${res.status})`);
  }
  const data = await res.json();
  return Array.isArray(data.results) ? data.results : [];
}

export async function reverseGeocode(lat: number, lon: number): Promise<SavedLocation> {
  const id = makeLocationId(lat, lon);
  try {
    const url = new URL(REVERSE_GEOCODE_BASE);
    url.searchParams.set('latitude', lat.toString());
    url.searchParams.set('longitude', lon.toString());
    url.searchParams.set('localityLanguage', 'en');

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error('Reverse geocode unavailable');
    const data = await res.json();

    const cityName =
      data.city ||
      data.locality ||
      data.principalSubdivision ||
      `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
    return {
      id,
      name: cityName,
      admin1: data.principalSubdivision && data.principalSubdivision !== cityName ? data.principalSubdivision : undefined,
      country: data.countryName || 'Current Location',
      latitude: lat,
      longitude: lon,
    };
  } catch {
    return {
      id,
      name: 'Current Location',
      country: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
      latitude: lat,
      longitude: lon,
    };
  }
}

export async function fetchWeatherBundle(location: SavedLocation, signal?: AbortSignal): Promise<WeatherBundle> {
  const forecastUrl = new URL(FORECAST_BASE);
  forecastUrl.searchParams.set('latitude', location.latitude.toString());
  forecastUrl.searchParams.set('longitude', location.longitude.toString());
  forecastUrl.searchParams.set('timezone', 'auto');
  forecastUrl.searchParams.set('forecast_days', '7');
  forecastUrl.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'rain',
      'showers',
      'snowfall',
      'weather_code',
      'cloud_cover',
      'pressure_msl',
      'surface_pressure',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
    ].join(',')
  );
  forecastUrl.searchParams.set(
    'hourly',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'visibility',
      'wind_speed_10m',
      'wind_direction_10m',
      'uv_index',
      'is_day',
    ].join(',')
  );
  forecastUrl.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'apparent_temperature_max',
      'apparent_temperature_min',
      'sunrise',
      'sunset',
      'daylight_duration',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'wind_gusts_10m_max',
      'wind_direction_10m_dominant',
    ].join(',')
  );

  const aqiUrl = new URL(AIR_QUALITY_BASE);
  aqiUrl.searchParams.set('latitude', location.latitude.toString());
  aqiUrl.searchParams.set('longitude', location.longitude.toString());
  aqiUrl.searchParams.set('timezone', 'auto');
  aqiUrl.searchParams.set(
    'current',
    [
      'us_aqi',
      'european_aqi',
      'pm10',
      'pm2_5',
      'carbon_monoxide',
      'nitrogen_dioxide',
      'sulphur_dioxide',
      'ozone',
      'uv_index',
    ].join(',')
  );

  const [forecastRes, aqiRes] = await Promise.all([
    fetch(forecastUrl.toString(), { signal }),
    fetch(aqiUrl.toString(), { signal }).catch(() => null),
  ]);

  if (!forecastRes.ok) {
    throw new Error(`Weather data unavailable (${forecastRes.status})`);
  }

  const forecastData = await forecastRes.json();
  let airQuality: AirQualityData = {
    usAqi: null,
    europeanAqi: null,
    pm25: null,
    pm10: null,
    ozone: null,
    nitrogenDioxide: null,
    sulphurDioxide: null,
    carbonMonoxide: null,
    uvIndex: null,
  };

  if (aqiRes && aqiRes.ok) {
    try {
      const aqiData = await aqiRes.json();
      if (aqiData.current) {
        airQuality = {
          usAqi: aqiData.current.us_aqi ?? null,
          europeanAqi: aqiData.current.european_aqi ?? null,
          pm25: aqiData.current.pm2_5 ?? null,
          pm10: aqiData.current.pm10 ?? null,
          ozone: aqiData.current.ozone ?? null,
          nitrogenDioxide: aqiData.current.nitrogen_dioxide ?? null,
          sulphurDioxide: aqiData.current.sulphur_dioxide ?? null,
          carbonMonoxide: aqiData.current.carbon_monoxide ?? null,
          uvIndex: aqiData.current.uv_index ?? null,
        };
      }
    } catch {
      // Non-fatal if AQI parsing fails
    }
  }

  const cur = forecastData.current;
  const currentTimeStr: string = cur.time;
  const currentHourPrefix = currentTimeStr.slice(0, 13);

  const allHourlyTimes: string[] = forecastData.hourly.time || [];
  let startIdx = allHourlyTimes.findIndex((t) => t.slice(0, 13) >= currentHourPrefix);
  if (startIdx < 0) startIdx = 0;

  const hourly: HourlyPoint[] = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, allHourlyTimes.length); i++) {
    hourly.push({
      time: allHourlyTimes[i],
      temperature: forecastData.hourly.temperature_2m[i],
      apparentTemperature: forecastData.hourly.apparent_temperature[i],
      humidity: forecastData.hourly.relative_humidity_2m[i],
      precipitationProbability: forecastData.hourly.precipitation_probability[i] ?? 0,
      precipitation: forecastData.hourly.precipitation[i] ?? 0,
      weatherCode: forecastData.hourly.weather_code[i],
      cloudCover: forecastData.hourly.cloud_cover[i] ?? 0,
      visibility: forecastData.hourly.visibility[i] ?? 10000,
      windSpeed: forecastData.hourly.wind_speed_10m[i],
      windDirection: forecastData.hourly.wind_direction_10m[i],
      uvIndex: forecastData.hourly.uv_index[i] ?? 0,
      isDay: forecastData.hourly.is_day[i] === 1,
    });
  }

  const dailyTimes: string[] = forecastData.daily.time || [];
  const daily: DailyForecast[] = dailyTimes.map((date, idx) => ({
    date,
    weatherCode: forecastData.daily.weather_code[idx],
    temperatureMax: forecastData.daily.temperature_2m_max[idx],
    temperatureMin: forecastData.daily.temperature_2m_min[idx],
    apparentTemperatureMax: forecastData.daily.apparent_temperature_max[idx],
    apparentTemperatureMin: forecastData.daily.apparent_temperature_min[idx],
    sunrise: forecastData.daily.sunrise[idx],
    sunset: forecastData.daily.sunset[idx],
    daylightDuration: forecastData.daily.daylight_duration[idx],
    uvIndexMax: forecastData.daily.uv_index_max[idx] ?? 0,
    precipitationSum: forecastData.daily.precipitation_sum[idx] ?? 0,
    precipitationProbabilityMax: forecastData.daily.precipitation_probability_max[idx] ?? 0,
    windSpeedMax: forecastData.daily.wind_speed_10m_max[idx],
    windGustsMax: forecastData.daily.wind_gusts_10m_max[idx],
    windDirectionDominant: forecastData.daily.wind_direction_10m_dominant[idx],
  }));

  return {
    location: {
      ...location,
      elevation: forecastData.elevation ?? location.elevation,
      timezone: forecastData.timezone,
    },
    timezone: forecastData.timezone || 'UTC',
    timezoneAbbreviation: forecastData.timezone_abbreviation || 'UTC',
    utcOffsetSeconds: forecastData.utc_offset_seconds ?? 0,
    elevation: forecastData.elevation ?? 0,
    current: {
      time: cur.time,
      temperature: cur.temperature_2m,
      apparentTemperature: cur.apparent_temperature,
      humidity: cur.relative_humidity_2m,
      isDay: cur.is_day === 1,
      precipitation: cur.precipitation ?? 0,
      rain: cur.rain ?? 0,
      showers: cur.showers ?? 0,
      snowfall: cur.snowfall ?? 0,
      weatherCode: cur.weather_code,
      cloudCover: cur.cloud_cover ?? 0,
      pressureMsl: cur.pressure_msl,
      surfacePressure: cur.surface_pressure,
      windSpeed: cur.wind_speed_10m,
      windDirection: cur.wind_direction_10m,
      windGusts: cur.wind_gusts_10m,
    },
    hourly,
    daily,
    airQuality,
    fetchedAt: Date.now(),
  };
}

export async function fetchStationSummaries(
  locations: SavedLocation[],
  signal?: AbortSignal
): Promise<Record<string, StationSummary>> {
  if (locations.length === 0) return {};

  const lats = locations.map((l) => l.latitude.toFixed(4)).join(',');
  const lons = locations.map((l) => l.longitude.toFixed(4)).join(',');

  const url = new URL(FORECAST_BASE);
  url.searchParams.set('latitude', lats);
  url.searchParams.set('longitude', lons);
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '1');
  url.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day'
  );
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min');

  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return {};

  const payload = await res.json();
  const items = Array.isArray(payload) ? payload : [payload];
  const map: Record<string, StationSummary> = {};

  locations.forEach((loc, idx) => {
    const entry = items[idx];
    if (entry && entry.current) {
      map[loc.id] = {
        locationId: loc.id,
        temperature: entry.current.temperature_2m,
        apparentTemperature: entry.current.apparent_temperature,
        humidity: entry.current.relative_humidity_2m,
        windSpeed: entry.current.wind_speed_10m,
        tempMax: entry.daily?.temperature_2m_max?.[0],
        tempMin: entry.daily?.temperature_2m_min?.[0],
        weatherCode: entry.current.weather_code,
        isDay: entry.current.is_day === 1,
        time: entry.current.time,
        timezone: entry.timezone || 'UTC',
        utcOffsetSeconds: entry.utc_offset_seconds ?? 0,
      };
    }
  });

  return map;
}
