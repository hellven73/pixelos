import { useState } from "react";
import { Clock3, RotateCcw, Save, Trash2 } from "lucide-react";
import { useOS } from "../core/store";
import { useExperience } from "../core/experience";
import "./pixelMemory.css";

type Memory = {
  id: string;
  label: string;
  created: number;
  state: {
    files: ReturnType<typeof useOS.getState>["files"];
    notes: ReturnType<typeof useOS.getState>["notes"];
    tasks: ReturnType<typeof useOS.getState>["tasks"];
    events: ReturnType<typeof useOS.getState>["events"];
    settings: ReturnType<typeof useOS.getState>["settings"];
    installed: ReturnType<typeof useOS.getState>["installed"];
    dock: ReturnType<typeof useOS.getState>["dock"];
    icons: ReturnType<typeof useOS.getState>["icons"];
    code: ReturnType<typeof useOS.getState>["code"];
    bookmarks: ReturnType<typeof useOS.getState>["bookmarks"];
    experience: ReturnType<typeof useExperience.getState>;
  };
};

const key = "pixelos-memory-v1";
function read(): Memory[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function write(items: Memory[]) {
  localStorage.setItem(key, JSON.stringify(items.slice(0, 12)));
}

export default function PixelMemory() {
  const [items, setItems] = useState<Memory[]>(read);
  const [label, setLabel] = useState("");
  const s = useOS();

  function save() {
    const state = useOS.getState();
    const memory: Memory = {
      id: crypto.randomUUID(),
      label: label.trim() || "Workspace " + new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" }),
      created: Date.now(),
      state: {
        files: state.files, notes: state.notes, tasks: state.tasks, events: state.events,
        settings: state.settings, installed: state.installed, dock: state.dock,
        icons: state.icons, code: state.code, bookmarks: state.bookmarks,
        experience: useExperience.getState(),
      },
    };
    const next = [memory, ...items];
    write(next); setItems(next); setLabel("");
    s.notify("Workspace saved", memory.label, undefined, "Pixel Memory");
  }

  function restore(memory: Memory) {
    const { experience, ...workspace } = memory.state;
    useOS.setState({ ...workspace, windows: [] });
    useExperience.setState(experience);
    s.notify("Workspace restored", memory.label, undefined, "Pixel Memory");
  }

  function remove(id: string) {
    const next = items.filter((item) => item.id !== id);
    write(next); setItems(next);
  }

  return <div className="settings-group pixel-memory">
    <div className="memory-create">
      <label><strong>Save this workspace</strong><small>Restore your apps, layout, widgets, files and settings later.</small><input aria-label="Workspace memory name" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Study setup"/></label>
      <button onClick={save}><Save size={16}/> Save snapshot</button>
    </div>
    {!items.length && <div className="empty"><Clock3 size={28}/><h3>No memories yet</h3><p>Save a workspace to create your first restore point.</p></div>}
    {items.map((item) => <article className="memory-card" key={item.id}><div><strong>{item.label}</strong><small>{new Date(item.created).toLocaleString()}</small></div><div><button onClick={() => restore(item)}><RotateCcw size={15}/> Restore</button><button aria-label={"Delete " + item.label} onClick={() => remove(item.id)}><Trash2 size={15}/></button></div></article>)}
  </div>;
}
