import { EventInput, WeatherCondition, WeatherReport } from '../types/planner';

function classifyWmoWeather(
  tempC: number,
  rainProb: number,
  wmoCode: number
): WeatherCondition {
  const isRainCode =
    (wmoCode >= 51 && wmoCode <= 67) ||
    (wmoCode >= 80 && wmoCode <= 82) ||
    (wmoCode >= 95 && wmoCode <= 99);

  if (isRainCode || rainProb >= 45) return 'rainy';
  if (tempC > 34) return 'hot';
  if (wmoCode === 2 || wmoCode === 3 || wmoCode === 45 || wmoCode === 48) {
    return 'cloudy';
  }
  return 'sunny';
}

export function estimateSeasonalWeather(
  city: string,
  dateStr: string
): WeatherReport {
  const cleanCity = city.trim() || 'India';
  const parsed = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  const month = Number.isNaN(parsed.getTime())
    ? new Date().getMonth() + 1
    : parsed.getMonth() + 1;

  const lower = cleanCity.toLowerCase();
  const isCoastalOrMonsoon =
    lower.includes('mumbai') ||
    lower.includes('pune') ||
    lower.includes('sangli') ||
    lower.includes('kolhapur') ||
    lower.includes('goa') ||
    lower.includes('kochi') ||
    lower.includes('chennai');

  let tempC = 28;
  let humidity = 52;
  let rainProb = 10;
  let condition: WeatherCondition = 'sunny';

  if (month >= 6 && month <= 9) {
    tempC = isCoastalOrMonsoon ? 26 : 31;
    humidity = 82;
    rainProb = isCoastalOrMonsoon ? 72 : 48;
    condition = 'rainy';
  } else if (month >= 4 && month <= 5) {
    tempC = 37;
    humidity = 38;
    rainProb = 10;
    condition = 'hot';
  } else if (month >= 10 && month <= 11) {
    tempC = 29;
    humidity = 58;
    rainProb = lower.includes('chennai') ? 55 : 16;
    condition = rainProb >= 45 ? 'rainy' : 'cloudy';
  } else {
    tempC = lower.includes('delhi') ? 21 : 27;
    humidity = 45;
    rainProb = 8;
    condition = 'sunny';
  }

  return {
    city: cleanCity,
    temperatureC: tempC,
    humidity,
    rainProbability: rainProb,
    condition,
    source: 'seasonal',
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchWeatherForCoords(
  lat: number,
  lon: number,
  cityLabel: string,
  dateStr: string
): Promise<WeatherReport> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,weather_code,relative_humidity_2m` +
      `&daily=temperature_2m_max,precipitation_probability_max,weather_code` +
      `&timezone=Asia%2FKolkata&forecast_days=16`;
    const data = await fetchJsonWithTimeout(url);

    const currentTempRaw = data?.current?.temperature_2m;
    const currentCodeRaw = data?.current?.weather_code;
    const humidityRaw = data?.current?.relative_humidity_2m;

    const dailyTimes: string[] = data?.daily?.time || [];
    const dateIdx = dateStr ? dailyTimes.indexOf(dateStr) : -1;

    // Always use actual live current temperature if today or missing future index;
    // if user picked a specific future date within forecast range (>1 day away), combine live current + forecast rain chance
    const isToday =
      !dateStr ||
      dateStr === new Date().toISOString().split('T')[0];

    const tempC =
      isToday || dateIdx < 0
        ? Number(Number(currentTempRaw ?? 28).toFixed(1))
        : Number(
            Number(
              data?.daily?.temperature_2m_max?.[dateIdx] ?? currentTempRaw ?? 28
            ).toFixed(1)
          );

    const rainProb = Math.round(
      Number(
        (dateIdx >= 0
          ? data?.daily?.precipitation_probability_max?.[dateIdx]
          : data?.daily?.precipitation_probability_max?.[0]) ?? 10
      )
    );

    const wmo = Number(
      (isToday || dateIdx < 0
        ? currentCodeRaw
        : data?.daily?.weather_code?.[dateIdx]) ??
        currentCodeRaw ??
        0
    );

    const humidity =
      humidityRaw != null ? Math.round(Number(humidityRaw)) : undefined;

    return {
      city: cityLabel,
      temperatureC: tempC,
      humidity,
      rainProbability: rainProb,
      condition: classifyWmoWeather(tempC, rainProb, wmo),
      source: 'live',
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return estimateSeasonalWeather(cityLabel, dateStr);
  }
}

interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  admin2?: string;
}

async function queryIndiaOpenMeteoGeocode(
  searchQuery: string,
  expectedState?: string,
  expectedDistrict?: string
): Promise<GeoResult | null> {
  try {
    const clean = searchQuery.trim();
    if (!clean) return null;
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      clean
    )}&countryCode=IN&count=10&language=en&format=json`;
    const geo = await fetchJsonWithTimeout(geoUrl);
    const results: GeoResult[] = geo?.results || [];
    if (results.length === 0) return null;

    if (expectedState && expectedDistrict) {
      const bothMatch = results.find(
        (r) =>
          (r.admin1 || '').toLowerCase().includes(expectedState.toLowerCase()) &&
          (r.admin2 || '').toLowerCase().includes(expectedDistrict.toLowerCase())
      );
      if (bothMatch) return bothMatch;
    }

    if (expectedState) {
      const stateMatch = results.find((r) =>
        (r.admin1 || '').toLowerCase().includes(expectedState.toLowerCase())
      );
      if (stateMatch) return stateMatch;
    }

    return results[0];
  } catch {
    return null;
  }
}

/**
 * Resolves exact Indian Town/Village -> Taluka -> District -> State via Open-Meteo (countryCode=IN)
 * and fetches actual live weather (Asia/Kolkata).
 */
export async function fetchWeatherForLocationHierarchy(
  input: EventInput
): Promise<WeatherReport> {
  const displayLabel =
    input.village && input.district
      ? `${input.village}, ${input.district}`
      : input.location || input.district || input.state || 'India';

  if (input.gpsCoords) {
    return fetchWeatherForCoords(
      input.gpsCoords.lat,
      input.gpsCoords.lon,
      displayLabel,
      input.date
    );
  }

  const candidateNames: string[] = [];
  if (input.village) candidateNames.push(input.village);
  if (input.taluka && input.taluka !== input.village) {
    candidateNames.push(input.taluka);
  }
  if (input.district) candidateNames.push(input.district);
  if (input.state) candidateNames.push(input.state);

  for (const name of candidateNames) {
    const hit = await queryIndiaOpenMeteoGeocode(
      name,
      input.state,
      input.district
    );
    if (hit) {
      return fetchWeatherForCoords(
        hit.latitude,
        hit.longitude,
        displayLabel,
        input.date
      );
    }
  }

  return estimateSeasonalWeather(displayLabel, input.date);
}

export async function reverseGeocodeCity(lat: number, lon: number): Promise<string> {
  try {
    const data = await fetchJsonWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
      4000
    );
    return data?.city || data?.locality || data?.principalSubdivision || 'My Location';
  } catch {
    return 'My Location';
  }
}
