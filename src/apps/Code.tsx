import { useEffect, useRef, useState } from "react";
import { EditorView, basicSetup } from "codemirror";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { css } from "@codemirror/lang-css";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  Play,
  Download,
  Upload,
  Plus,
  WandSparkles,
  Code2,
  FileCode2,
  Terminal,
  RefreshCw,
  SplitSquareHorizontal,
  FolderPlus,
  X,
} from "lucide-react";
import JSZip from "jszip";
import { useOS, download } from "../core/store";
export default function Code() {
  const s = useOS();
  const names = Object.keys(s.code);
  const [file, setFile] = useState(names[0] || "index.html");
  const [revision, setRevision] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [src, setSrc] = useState("");
  const [projectName, setProjectName] = useState("My first project");
  const [phonePreview, setPhonePreview] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const mount = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("All changes saved");
  useEffect(() => {
    if (!mount.current) return;
    const ext = file.split(".").pop();
    const view = new EditorView({
      doc: useOS.getState().code[file] || "",
      extensions: [
        basicSetup,
        ext === "html"
          ? html()
          : ext === "css"
            ? css()
            : javascript({ typescript: ext === "ts" }),
        ...(s.settings.theme === "light" ? [] : [oneDark]),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            useOS.setState((st) => ({
              code: { ...st.code, [file]: update.state.doc.toString() },
            }));
          }
        }),
      ],
      parent: mount.current,
    });
    return () => view.destroy();
  }, [file, revision, s.settings.theme]);
  const run = () => {
    const code = useOS.getState().code;
    const page =
      code["index.html"] ||
      Object.entries(code).find(([k]) => k.endsWith(".html"))?.[1] ||
      "<main></main>";
    const style = code["style.css"] || "";
    const script = code["script.js"] || "";
    setLogs([]);
    const bridge = `<script>['log','warn','error','info'].forEach(k=>{console[k]=(...args)=>parent.postMessage({pixelosConsole:true,text:k+': '+args.map(a=>{try{return typeof a==='object'?JSON.stringify(a):String(a)}catch{return '[value]'}}).join(' ')},'*')});addEventListener('error',e=>console.error(e.message));<\/script>`;
    setSrc(
      `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none';"><style>${style.replace(/<\/style/gi, "<\\/style")}</style>${bridge}${page}<script>${script.replace(/<\/script/gi, "<\\/script")}<\/script>`,
    );
    setShowPreview(true);
    setPhonePreview(true);
  };
  useEffect(() => {
    run();
    setPhonePreview(false);
    const receive = (e: MessageEvent) => {
      if (
        e.source === frame.current?.contentWindow &&
        e.data?.pixelosConsole &&
        typeof e.data.text === "string"
      )
        setLogs((l) => [...l, e.data.text.slice(0, 10000)].slice(-100));
    };
    addEventListener("message", receive);
    return () => removeEventListener("message", receive);
  }, []);
  async function format() {
    try {
      const prettier = await import("prettier/standalone");
      const htmlPlugin = await import("prettier/plugins/html");
      const cssPlugin = await import("prettier/plugins/postcss");
      const babel = await import("prettier/plugins/babel");
      const estree = await import("prettier/plugins/estree");
      const parser = file.endsWith(".html")
        ? "html"
        : file.endsWith(".css")
          ? "css"
          : file.endsWith(".json")
            ? "json"
            : "babel";
      const formatted = await prettier.format(
        useOS.getState().code[file] || "",
        {
          parser,
          plugins: [htmlPlugin, cssPlugin, babel, estree],
          tabWidth: 2,
        },
      );
      useOS.setState((st) => ({ code: { ...st.code, [file]: formatted } }));
      setRevision((v) => v + 1);
      setStatus("Code formatted");
    } catch (e) {
      setStatus("Format: " + (e as Error).message);
    }
  }
  async function exportZip() {
    const zip = new JSZip();
    Object.entries(s.code).forEach(([name, content]) =>
      zip.file(name, content),
    );
    download(
      projectName.replace(/[^a-z0-9-]/gi, "-") + ".zip",
      await zip.generateAsync({ type: "blob" }),
    );
  }
  async function importZip(f: File) {
    try {
      if (f.size > 10 * 1024 * 1024) throw Error("ZIP limit is 10 MB.");
      const zip = await JSZip.loadAsync(f);
      const code: Record<string, string> = {};
      let total = 0;
      for (const entry of Object.values(zip.files)) {
        if (entry.dir || !/\.(html|css|js|json|txt|md|ts)$/i.test(entry.name))
          continue;
        if (entry.name.includes("..") || entry.name.startsWith("/"))
          throw Error("Unsafe project path.");
        const text = await entry.async("string");
        total += text.length;
        if (total > 5 * 1024 * 1024 || Object.keys(code).length > 100)
          throw Error("Expanded project exceeds limits.");
        code[entry.name] = text;
      }
      if (!Object.keys(code).length) throw Error("No supported source files.");
      if (
        !confirm(
          "Replace the current code project? Export it first to keep a copy.",
        )
      )
        return;
      useOS.setState({ code });
      setFile(Object.keys(code)[0]);
      setRevision((v) => v + 1);
      setStatus("Project imported");
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  const newFile = () => {
    const name = prompt("File path (for example components/card.html)");
    if (!name) return;
    if (
      name.includes("..") ||
      name.startsWith("/") ||
      !name.trim() ||
      s.code[name] !== undefined
    ) {
      setStatus("Use a new, safe relative file path.");
      return;
    }
    useOS.setState({ code: { ...s.code, [name]: "" } });
    setFile(name);
  };
  return (
    <div className={"code-app " + (phonePreview ? "phone-code-preview" : "")}>
      <div className="app-toolbar">
        <Code2 size={17} />
        <input
          className="project-name"
          aria-label="Project name"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
        />
        <span className="spacer" />
        <button
          onClick={() => setShowPreview(!showPreview)}
          title="Toggle preview"
        >
          <SplitSquareHorizontal size={16} />
        </button>
        <button
          onClick={() => upload.current?.click()}
          title="Import project ZIP"
        >
          <Upload size={16} />
        </button>
        <button onClick={exportZip} title="Download project ZIP">
          <Download size={16} />
        </button>
        <button onClick={format} title="Format code">
          <WandSparkles size={16} />
        </button>
        <button className="primary" onClick={run}>
          <Play size={14} />
          Run
        </button>
        <input
          hidden
          ref={upload}
          type="file"
          accept=".zip"
          onChange={(e) => {
            if (e.target.files?.[0]) void importZip(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </div>
      <div className="phone-code-mode">
        <button
          className={!phonePreview ? "selected" : ""}
          onClick={() => setPhonePreview(false)}
        >
          Editor
        </button>
        <button
          className={phonePreview ? "selected" : ""}
          onClick={() => {
            setShowPreview(true);
            setPhonePreview(true);
          }}
        >
          Preview
        </button>
      </div>
      <div className="code-workspace">
        <aside className="code-tree">
          <div className="sidebar-label">
            EXPLORER
            <button title="New file" onClick={newFile}>
              <Plus size={14} />
            </button>
          </div>
          {names.map((name) => (
            <button
              key={name}
              className={file === name ? "selected" : ""}
              onClick={() => setFile(name)}
            >
              <FileCode2 size={14} />
              <span>{name}</span>
            </button>
          ))}
        </aside>
        <main className="code-editor-area">
          <div className="code-tabs">
            {names.map((name) => (
              <button
                key={name}
                className={file === name ? "selected" : ""}
                onClick={() => setFile(name)}
              >
                <FileCode2 size={13} />
                {name}
                <span
                  title="Delete file"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Delete " + name + "?")) {
                      const code = { ...s.code };
                      delete code[name];
                      useOS.setState({ code });
                      setFile(Object.keys(code)[0] || "index.html");
                      setRevision((v) => v + 1);
                    }
                  }}
                >
                  <X size={12} />
                </span>
              </button>
            ))}
            <button aria-label="New file" onClick={newFile}>
              <Plus size={15} />
            </button>
          </div>
          <div className="codemirror" ref={mount} />
        </main>
        {showPreview && (
          <aside className="code-preview">
            <header>
              <span>
                <span className="status-dot" />
                Live preview
              </span>
              <button title="Refresh preview" onClick={run}>
                <RefreshCw size={14} />
              </button>
            </header>
            <iframe
              ref={frame}
              title="Sandboxed website preview"
              sandbox="allow-scripts"
              srcDoc={src}
            />
            <div className="code-console">
              <header>
                <span>
                  <Terminal size={13} /> Console
                </span>
                <button onClick={() => setLogs([])}>Clear</button>
              </header>
              {logs.length ? (
                logs.map((l, i) => <pre key={i}>{l}</pre>)
              ) : (
                <p>Run your project. Console output appears here.</p>
              )}
            </div>
          </aside>
        )}
      </div>
      <footer className="app-status">
        <span>{status}</span>
        <span>
          Ctrl / Cmd + F to find · Ctrl / Cmd + H to replace · sandboxed
          execution
        </span>
      </footer>
    </div>
  );
}
