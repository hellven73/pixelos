import { useEffect, useRef, useState } from "react";
import { EditorView, basicSetup } from "codemirror";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { oneDark } from "@codemirror/theme-one-dark";
import { Download, Upload, Plus, Play, LayoutGrid, Trash2 } from "lucide-react";
import {
  useExperience,
  widgetTemplates,
  sandboxDocument,
  validateExperience,
  type DesktopWidget,
} from "../core/experience";
import { download, uid, useOS } from "../core/store";
export default function Studio() {
  const x = useExperience();
  const s = useOS();
  const [title, setTitle] = useState("My widget");
  const [source, setSource] = useState({ ...widgetTemplates[0] });
  const [tab, setTab] = useState<"html" | "css" | "js">("html");
  const [revision, setRevision] = useState(0);
  const [preview, setPreview] = useState(
    sandboxDocument(source.html, source.css, source.js),
  );
  const [width, setWidth] = useState(280);
  const [height, setHeight] = useState(190);
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState(
    "Opaque-origin sandbox · remote fetch and assets blocked · no workspace permissions.",
  );
  const mount = useRef<HTMLDivElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const sourceRef = useRef(source);
  sourceRef.current = source;
  useEffect(() => {
    if (!mount.current) return;
    const view = new EditorView({
      doc: sourceRef.current[tab],
      parent: mount.current,
      extensions: [
        basicSetup,
        tab === "html" ? html() : tab === "css" ? css() : javascript(),
        ...(s.settings.theme === "light" ? [] : [oneDark]),
        EditorView.lineWrapping,
        EditorView.updateListener.of((u) => {
          if (u.docChanged)
            setSource((v) => ({ ...v, [tab]: u.state.doc.toString() }));
        }),
      ],
    });
    return () => view.destroy();
  }, [tab, revision, s.settings.theme]);
  useEffect(() => {
    const t = setTimeout(
      () => setPreview(sandboxDocument(source.html, source.css, source.js)),
      700,
    );
    return () => clearTimeout(t);
  }, [source]);
  function save() {
    const previous = x.widgets.find((w) => w.id === editing);
    const w: DesktopWidget = {
      id: editing || uid(),
      kind: "custom",
      title: title.trim() || "My widget",
      x: previous?.x ?? 560,
      y: previous?.y ?? 86,
      w: width,
      h: height,
      desk: previous?.desk ?? s.desktop,
      ...source,
    };
    if (editing) x.widget(editing, w);
    else x.patch({ widgets: [...x.widgets, w] });
    setEditing(w.id);
    setStatus(
      "Saved to this desktop. Drag its title to move; use the corner to resize.",
    );
    s.pref({ widgets: true });
  }
  return (
    <div className="studio-app">
      <aside className="studio-library">
        <span className="eyebrow">PIXEL STUDIO</span>
        <h2>
          Small canvas.
          <br />
          Big ideas.
        </h2>
        <h3>Templates</h3>
        {widgetTemplates.map((t) => (
          <button
            key={t.name}
            onClick={() => {
              setSource({ ...t });
              setTitle(t.name);
              setEditing(null);
              setRevision((v) => v + 1);
            }}
          >
            <Plus size={15} />
            {t.name}
          </button>
        ))}
        <h3>Desktop widgets</h3>
        {x.widgets
          .filter((w) => w.kind === "custom")
          .map((w) => (
            <div className="studio-saved" key={w.id}>
              <button
                onClick={() => {
                  setSource({
                    name: w.title,
                    html: w.html || "",
                    css: w.css || "",
                    js: w.js || "",
                  });
                  setTitle(w.title);
                  setWidth(w.w);
                  setHeight(w.h);
                  setEditing(w.id);
                  setRevision((v) => v + 1);
                }}
              >
                <LayoutGrid size={15} />
                {w.title}
              </button>
              <button
                aria-label={`Delete ${w.title}`}
                onClick={() =>
                  x.patch({ widgets: x.widgets.filter((v) => v.id !== w.id) })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
      </aside>
      <main className="studio-main">
        <header className="app-toolbar">
          <input
            aria-label="Widget name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <span className="spacer" />
          <button title="Import widget" onClick={() => upload.current?.click()}>
            <Upload size={16} />
          </button>
          <button
            title="Export widget"
            onClick={() =>
              download(
                title.replace(/[^a-z0-9-]/gi, "-") + ".pixelwidget.json",
                JSON.stringify(
                  { kind: "custom", title, w: width, h: height, ...source },
                  null,
                  2,
                ),
              )
            }
          >
            <Download size={16} />
          </button>
          <button className="primary" onClick={save}>
            Save to desktop
          </button>
          <input
            type="file"
            hidden
            ref={upload}
            accept=".json"
            onChange={async (e) => {
              try {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 300000) throw Error("Widget limit is 300 KB");
                const p = JSON.parse(await f.text());
                const w = validateExperience({
                  widgets: [{ ...p, id: uid(), kind: "custom" }],
                }).widgets[0];
                if (!w) throw Error("Invalid widget");
                setSource({
                  name: w.title,
                  html: w.html || "",
                  css: w.css || "",
                  js: w.js || "",
                });
                setTitle(w.title);
                setWidth(w.w);
                setHeight(w.h);
                setEditing(null);
                setRevision((v) => v + 1);
                setStatus("Imported. Review the source before saving.");
              } catch (err) {
                setStatus(String(err));
              }
              e.target.value = "";
            }}
          />
        </header>
        <div className="studio-panes">
          <section className="studio-code">
            <nav>
              {(["html", "css", "js"] as const).map((t) => (
                <button
                  key={t}
                  className={t === tab ? "selected" : ""}
                  onClick={() => setTab(t)}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </nav>
            <div className="studio-editor" ref={mount} />
          </section>
          <section className="studio-preview">
            <header>
              <span className="eyebrow">LIVE PREVIEW</span>
              <button
                aria-label="Restart widget preview"
                onClick={() =>
                  setPreview(
                    sandboxDocument(source.html, source.css, source.js) + " ",
                  )
                }
              >
                <Play size={14} />
              </button>
            </header>
            <div className="studio-canvas">
              <iframe
                title="Widget preview"
                sandbox="allow-scripts"
                srcDoc={preview}
                style={{ width, height, maxWidth: "100%" }}
              />
            </div>
            <div className="widget-dimensions">
              <label>
                Width
                <input
                  aria-label="Widget width"
                  type="number"
                  min={200}
                  max={900}
                  value={width}
                  onChange={(e) =>
                    setWidth(
                      Math.max(200, Math.min(900, Number(e.target.value))),
                    )
                  }
                />
              </label>
              <label>
                Height
                <input
                  aria-label="Widget height"
                  type="number"
                  min={140}
                  max={800}
                  value={height}
                  onChange={(e) =>
                    setHeight(
                      Math.max(140, Math.min(800, Number(e.target.value))),
                    )
                  }
                />
              </label>
            </div>
          </section>
        </div>
        <footer className="app-status" role="status">
          {status}
        </footer>
      </main>
    </div>
  );
}
