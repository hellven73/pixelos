import { useEffect, useState } from "react";
import { readWeatherCity, saveWeatherCity } from "../core/WeatherWidget";
import { Search, Navigation, CloudSun } from "lucide-react";
type City = {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
};
type Forecast = {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weather_code: number[];
  };
};
const condition = (n: number) =>
  n === 0
    ? "Clear sky"
    : n <= 3
      ? "Partly cloudy"
      : n <= 48
        ? "Fog"
        : n <= 67
          ? "Rain"
          : n <= 77
            ? "Snow"
            : n <= 82
              ? "Showers"
              : n <= 86
                ? "Snow showers"
                : "Thunderstorms";
export default function Weather() {
  const [q, setQ] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [city, setCity] = useState<City | null>(null);
  const [data, setData] = useState<Forecast | null>(null);
  const [status, setStatus] = useState(
    "Search for a city to see live weather.",
  );
  async function load(c: City) {
    setCity(c);
    setStatus("Loading weather…");
    setData(null);
    try {
      const r = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${c.latitude}&longitude=${c.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=5`,
      );
      if (!r.ok) throw Error();
      setData(await r.json());
      setStatus(
        "Updated " +
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
      );
      setCities([]);
    } catch {
      setStatus("Weather is unavailable. Check your connection and try again.");
    }
  }
  useEffect(() => { void load(readWeatherCity()); }, []);
  return (
    <div className="weather-app premium-app">
      <header>
        <CloudSun size={25} />
        <h1>Weather</h1>
      </header>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setStatus("Searching…");
          try {
            const r = await fetch(
              "https://geocoding-api.open-meteo.com/v1/search?name=" +
                encodeURIComponent(q) +
                "&count=6&language=en&format=json",
            );
            if (!r.ok) throw Error();
            const d = await r.json();
            setCities(d.results || []);
            setStatus(
              d.results?.length ? "Choose a location." : "No cities found.",
            );
          } catch {
            setStatus("City search is unavailable.");
          }
        }}
      >
        <input
          aria-label="City name"
          placeholder="Search a city"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          required
          minLength={2}
        />
        <button type="submit" aria-label="Search city">
          <Search size={18} />
        </button>
        <button
          type="button"
          onClick={() => {
            if (!navigator.geolocation) {
              setStatus("Location is not supported here.");
              return;
            }
            setStatus("Waiting for location permission…");
            navigator.geolocation.getCurrentPosition(
              (p) =>
                void load({
                  name: "Your location",
                  latitude: p.coords.latitude,
                  longitude: p.coords.longitude,
                }),
              () =>
                setStatus(
                  "Location unavailable. You can search by city instead.",
                ),
              { timeout: 10000 },
            );
          }}
        >
          <Navigation size={16} />
          Use location
        </button>
      </form>
      <p role="status" className="muted">
        {status}
      </p>
      {cities.map((c, i) => (
        <button className="city-result" key={i} onClick={() => { saveWeatherCity(c); void load(c); }}>
          {c.name}
          <span>{c.country}</span>
        </button>
      ))}
      {data && city && (
        <>
          <div className="weather-current">
            <span className="eyebrow">{city.name}</span>
            <strong>{Math.round(data.current.temperature_2m)}°</strong>
            <h2>{condition(data.current.weather_code)}</h2>
            <p>
              Feels like {Math.round(data.current.apparent_temperature)}° ·
              Humidity {data.current.relative_humidity_2m}% · Wind{" "}
              {data.current.wind_speed_10m} km/h
            </p>
          </div>
          <div className="forecast-days">
            {data.daily.time.map((day, i) => (
              <article key={day}>
                <strong>
                  {new Date(day + "T12:00:00").toLocaleDateString([], {
                    weekday: "short",
                  })}
                </strong>
                <CloudSun size={26} />
                <small>{condition(data.daily.weather_code[i])}</small>
                <span>
                  {Math.round(data.daily.temperature_2m_max[i])}°{" "}
                  <span className="muted">
                    {Math.round(data.daily.temperature_2m_min[i])}°
                  </span>
                </span>
              </article>
            ))}
          </div>
        </>
      )}
      <footer>
        Weather:{" "}
        <a
          href="https://open-meteo.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open-Meteo
        </a>{" "}
        · Forecasts may change.
      </footer>
    </div>
  );
}
