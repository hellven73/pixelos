import { useEffect, useState } from "react";
import { Cloud, CloudSun, CloudRain, CloudSnow, CloudFog, CloudLightning, Moon, Sun, RefreshCw } from "lucide-react";

export type WidgetCity = { name: string; latitude: number; longitude: number; country?: string };
const cityKey = "pixelos-weather-city-v1";
const cityEvent = "pixelos-weather-city-change";
const defaultCity: WidgetCity = { name: "Sydney", latitude: -33.87, longitude: 151.21, country: "Australia" };
export function readWeatherCity(): WidgetCity {
  try {
    const city = JSON.parse(localStorage.getItem(cityKey) || "null");
    if (city && typeof city.name === "string" && city.name.length > 0 && city.name.length < 100 &&
        Number.isFinite(city.latitude) && Math.abs(city.latitude) <= 90 &&
        Number.isFinite(city.longitude) && Math.abs(city.longitude) <= 180) return city;
  } catch {}
  return defaultCity;
}
export function saveWeatherCity(city: WidgetCity) {
  // Only manually selected city locations are stored by the Weather app.
  try { localStorage.setItem(cityKey, JSON.stringify(city)); } catch {}
  window.dispatchEvent(new Event(cityEvent));
}

type Conditions = { temperature_2m: number; weather_code: number; is_day: number };
type WeatherData = { current: Conditions; daily: { temperature_2m_max: number[]; temperature_2m_min: number[] } };
type Snapshot = { data: WeatherData; updated: number };
const cache = new Map<string, Snapshot>();
const pending = new Map<string, Promise<Snapshot>>();
const keyFor = (city: WidgetCity) => city.latitude.toFixed(3) + "," + city.longitude.toFixed(3);
export function weatherDescription(code: number) {
  if (code === 0) return "Clear";
  if (code === 1 || code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 85 && code <= 86) return "Snow showers";
  if (code >= 95 && code <= 99) return "Thunderstorms";
  return "Conditions unavailable";
}
function WeatherIcon({ code, day }: { code: number; day: number }) {
  const Icon = code === 0 ? day ? Sun : Moon : code < 3 ? CloudSun : code === 3 ? Cloud : code <= 48 ? CloudFog : code <= 67 ? CloudRain : code <= 77 ? CloudSnow : code <= 82 ? CloudRain : code <= 86 ? CloudSnow : CloudLightning;
  return <Icon className="widget-weather-icon" size={43} strokeWidth={1.6} aria-hidden="true" />;
}
const expiry = 15 * 60 * 1000;
async function weatherFor(city: WidgetCity, force = false): Promise<Snapshot> {
  const key = keyFor(city), previous = cache.get(key);
  if (!force && previous && Date.now() - previous.updated < expiry) return previous;
  const running = pending.get(key);
  if (running) return running;
  const request = (async () => {
    const params = new URLSearchParams({ latitude: String(city.latitude), longitude: String(city.longitude), current: "temperature_2m,weather_code,is_day", daily: "temperature_2m_max,temperature_2m_min", forecast_days: "1", timezone: "auto" });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, { signal: controller.signal });
      if (!response.ok) throw new Error("Weather unavailable");
      const data: WeatherData = await response.json();
      if (!Number.isFinite(data.current?.temperature_2m) || !Number.isFinite(data.current?.weather_code) ||
          !Number.isFinite(data.daily?.temperature_2m_max?.[0]) || !Number.isFinite(data.daily?.temperature_2m_min?.[0])) throw new Error("Invalid weather response");
      const snapshot = { data, updated: Date.now() };
      cache.set(key, snapshot);
      return snapshot;
    } finally { clearTimeout(timeout); }
  })();
  pending.set(key, request);
  try { return await request; } finally { pending.delete(key); }
}
export function WeatherWidget({ onOpen }: { onOpen: () => void }) {
  const [city, setCity] = useState(readWeatherCity);
  const [snapshot, setSnapshot] = useState<Snapshot | undefined>(() => cache.get(keyFor(city)));
  const [status, setStatus] = useState("Loading weather…");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const update = () => setCity(readWeatherCity());
    const storage = (event: StorageEvent) => { if (event.key === cityKey) update(); };
    window.addEventListener(cityEvent, update);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener(cityEvent, update); window.removeEventListener("storage", storage); };
  }, []);
  useEffect(() => {
    let active = true;
    setSnapshot(cache.get(keyFor(city)));
    const load = async (force = false) => {
      if (!document.hidden) {
        setStatus("Updating…");
        try {
          const result = await weatherFor(city, force);
          if (active) { setSnapshot(result); setStatus(""); }
        } catch { if (active) setStatus("Weather unavailable"); }
      }
    };
    void load(refresh > 0);
    const timer = window.setInterval(() => void load(), expiry);
    const visible = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", visible);
    return () => { active = false; clearInterval(timer); document.removeEventListener("visibilitychange", visible); };
  }, [city.latitude, city.longitude, refresh]);
  const data = snapshot?.data;
  return <div className="widget-weather-content">
    <button className="widget-weather-main" onClick={onOpen} aria-label={"Open weather for " + city.name}>
      <strong className="weather-place">{city.name}</strong>
      {data ? <>
        <div className="widget-weather-reading"><span>{Math.round(data.current.temperature_2m)}°</span><WeatherIcon code={data.current.weather_code} day={data.current.is_day} /></div>
        <span className="weather-desc">{weatherDescription(data.current.weather_code)}</span>
        <small>H {Math.round(data.daily.temperature_2m_max[0])}° · L {Math.round(data.daily.temperature_2m_min[0])}°</small>
      </> : <div className="widget-weather-empty"><CloudSun size={34} /><span>{status}</span></div>}
    </button>
    <div className="widget-weather-footer"><small title={snapshot ? "Updated " + new Date(snapshot.updated).toLocaleString() : "Open-Meteo weather"}>{status === "Weather unavailable" && data ? "Last known · retry" : status === "Updating…" && data ? "Updating…" : "Open-Meteo"}</small><button aria-label="Refresh weather" onClick={() => setRefresh(n => n + 1)}><RefreshCw size={12} /></button></div>
  </div>;
}
