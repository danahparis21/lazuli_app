import * as Location from 'expo-location';

export interface LocalWeatherResult {
  granted: boolean;
  tempC: number | null;
  isHot: boolean;
}

/**
 * Requests location permission (if not already decided) and fetches the user's
 * current temperature from Open-Meteo (free, no API key required).
 * If permission is denied, gracefully skips weather-based reminders.
 */
export async function fetchLocalWeather(): Promise<LocalWeatherResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return { granted: false, tempC: null, isHot: false };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = pos.coords;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}&current=temperature_2m`;

    const res = await fetch(url);
    if (!res.ok) {
      return { granted: true, tempC: null, isHot: false };
    }

    const data = await res.json();
    const rawTemp = data?.current?.temperature_2m;
    if (typeof rawTemp !== 'number') {
      return { granted: true, tempC: null, isHot: false };
    }

    const tempC = Math.round(rawTemp);
    return {
      granted: true,
      tempC,
      isHot: tempC >= 30,
    };
  } catch {
    return { granted: false, tempC: null, isHot: false };
  }
}
