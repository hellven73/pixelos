import { useMemo } from "react";
import { BarChart3, CalendarDays, LockKeyhole, Sparkles } from "lucide-react";
import { useOS } from "../core/store";
import "./pixelWrapped.css";

type Usage = Record<string, number>;
function readUsage(): Usage {
  try { return JSON.parse(localStorage.getItem("pixelos-usage-v1") || "{}"); } catch { return {}; }
}
export default function PixelWrapped() {
  const s = useOS();
  const usage = useMemo(readUsage, []);
  const ranked = Object.entries(usage).sort((a, b) => b[1] - a[1]);
  const total = ranked.reduce((sum, [, value]) => sum + value, 0);
  const favourite = ranked[0]?.[0] || "PixelOS";
  if (!s.settings.usageTracking) return <div className="wrapped-empty"><LockKeyhole size={42}/><h1>Pixel Wrapped is opt-in</h1><p>Turn on local usage tracking in Settings → Privacy to build your annual recap. Nothing is uploaded.</p><button onClick={() => s.open("settings", "Privacy")}>Open privacy settings</button></div>;
  return <div className="wrapped-app">
    <header><span className="eyebrow">PIXELOS WRAPPED · 2026</span><h1>Your year,<br/><em>in pixels.</em></h1><p>A private recap generated from this browser only.</p></header>
    <section className="wrapped-hero"><Sparkles size={30}/><strong>{total || 0}</strong><span>app sessions tracked</span><small>Favourite space: {favourite}</small></section>
    <div className="wrapped-grid">
      <article><BarChart3 size={22}/><strong>Top apps</strong>{ranked.slice(0, 5).map(([name, count]) => <div className="wrapped-row" key={name}><span>{name}</span><b>{count}</b></div>)}{!ranked.length&&<p>No sessions yet. Open some apps and come back.</p>}</article>
      <article><CalendarDays size={22}/><strong>Workspace stats</strong><div className="wrapped-stat"><span>Notes</span><b>{s.notes.length}</b></div><div className="wrapped-stat"><span>Tasks completed</span><b>{s.tasks.filter((task) => task.done).length}</b></div><div className="wrapped-stat"><span>Saved events</span><b>{s.events.length}</b></div></article>
    </div>
  </div>;
}
