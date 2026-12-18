export type UnitSystem = 'metric' | 'imperial';

export type ThemeMode = 'light' | 'dark';

export type ClockStyle = 'digital' | 'analog';

export type IconStyle = 'duotone' | 'monoline';

export type PalettePreset = 'yuletide' | 'auto' | 'ocean' | 'sage' | 'amber' | 'indigo';

export type AtmosphereTone = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog';

export interface AgendaItem {
  id: string;
  text: string;
  time?: string;
  done: boolean;
}

export interface SavedLocation {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  timezone?: string;
}

export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

export interface CurrentObservation {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  isDay: boolean;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  weatherCode: number;
  cloudCover: number;
  pressureMsl: number;
  surfacePressure: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
}

export interface HourlyPoint {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  cloudCover: number;
  visibility: number;
  windSpeed: number;
  windDirection: number;
  uvIndex: number;
  isDay: boolean;
}

export interface DailyForecast {
  date: string;
  weatherCode: number;
  temperatureMax: number;
  temperatureMin: number;
  apparentTemperatureMax: number;
  apparentTemperatureMin: number;
  sunrise: string;
  sunset: string;
  daylightDuration: number;
  uvIndexMax: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  windGustsMax: number;
  windDirectionDominant: number;
}

export interface AirQualityData {
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogenDioxide: number | null;
  sulphurDioxide: number | null;
  carbonMonoxide: number | null;
  uvIndex: number | null;
}

export interface WeatherBundle {
  location: SavedLocation;
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  elevation: number;
  current: CurrentObservation;
  hourly: HourlyPoint[];
  daily: DailyForecast[];
  airQuality: AirQualityData;
  fetchedAt: number;
}

export interface StationSummary {
  locationId: string;
  temperature: number;
  apparentTemperature?: number;
  tempMax?: number;
  tempMin?: number;
  windSpeed?: number;
  humidity?: number;
  weatherCode: number;
  isDay: boolean;
  time: string;
  timezone: string;
  utcOffsetSeconds: number;
}
