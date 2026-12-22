import { useState, useRef } from "react";
import { usePhoneLayout } from "../phone/layout";
import {
  Folder,
  Eye,
  FileText,
  Image,
  Music,
  Home,
  Clock,
  Star,
  Trash2,
  Search,
  LayoutGrid,
  List,
  Plus,
  Upload,
  Download,
  ChevronRight,
  ChevronLeft,
  Copy,
  Scissors,
  Clipboard,
  Edit3,
  X,
  HardDrive,
} from "lucide-react";
import { useOS, importFiles, download, uid } from "../core/store";
import type { VFile } from "../core/types";
let clipboard: { ids: string[]; cut: boolean } | null = null;
export default function Files({ payload }: { payload?: string }) {
  const s = useOS();
  const phone = usePhoneLayout();
  const target = s.files.find((f) => f.id === payload);
  const [folder, setFolder] = useState<string | null>(
    target?.kind === "folder" ? target.id : (target?.parent ?? null),
  );
  const [section, setSection] = useState("home");
  const [q, setQ] = useState("");
  const [view, setView] = useState("grid");
  const [sort, setSort] = useState<"name" | "modified" | "size">("name");
  const [selected, setSelected] = useState<string[]>(
    target?.kind === "file" ? [target.id] : [],
  );
  const [preview, setPreview] = useState<string | null>(
    target?.kind === "file" ? target.id : null,
  );
  const [dialog, setDialog] = useState<{
    kind: "folder" | "file" | "rename";
    name: string;
  } | null>(null);
  const [error, setError] = useState("");
  const upload = useRef<HTMLInputElement>(null);
  const f = s.files.find((f) => f.id === preview);
  const visible = s.files
    .filter((f) =>
      section === "trash"
        ? f.trash
        : !f.trash &&
          (q
            ? f.name.toLowerCase().includes(q.toLowerCase())
            : section === "star"
              ? f.star
              : section === "recent"
                ? f.kind === "file"
                : f.parent === folder),
    )
    .sort((a, b) => {
      if (section === "recent") return b.modified - a.modified;
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      if (sort === "modified")
        return b.modified - a.modified || a.name.localeCompare(b.name);
      if (sort === "size")
        return (
          b.content.length - a.content.length || a.name.localeCompare(b.name)
        );
      return a.name.localeCompare(b.name);
    });
  const path: VFile[] = [];
  let ancestor = folder;
  while (ancestor && !path.some((v) => v.id === ancestor)) {
    const parent = s.files.find((f) => f.id === ancestor);
    if (!parent) break;
    path.unshift(parent);
    ancestor = parent.parent;
  }
  const navigate = (next: string | null) => {
    setFolder(next);
    setSection("home");
    setSelected([]);
    setQ("");
    setError("");
  };
  const current = folder
    ? s.files.find((f) => f.id === folder)?.name
    : "All files";
  const size = s.files.reduce((n, f) => n + new Blob([f.content]).size, 0);
  const run = (fn: () => void) => {
    try {
      fn();
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  function open(file: VFile) {
    if (file.kind === "folder") {
      navigate(file.id);
    } else setPreview(file.id);
  }
  function copyTree(id: string, parent: string | null) {
    const all = useOS.getState().files;
    const f = all.find((f) => f.id === id);
    if (!f) return;
    const name = all.some(
      (v) => v.parent === parent && v.name === f.name && !v.trash,
    )
      ? f.name + " copy"
      : f.name;
    const newId = useOS
      .getState()
      .addFile({ ...f, id: undefined, name, parent, trash: false });
    if (f.kind === "folder")
      all
        .filter((v) => v.parent === id && !v.trash)
        .forEach((child) => copyTree(child.id, newId));
  }
  function paste() {
    run(() => {
      if (!clipboard) return;
      clipboard.ids.forEach((id) => {
        let p = folder;
        while (p) {
          if (p === id)
            throw Error(
              "Cannot paste a folder into itself or its descendants.",
            );
          p = s.files.find((f) => f.id === p)?.parent ?? null;
        }
        if (clipboard!.cut) s.moveFile(id, folder);
        else copyTree(id, folder);
      });
      if (clipboard.cut) clipboard = null;
    });
  }
  const icon = (file: VFile) =>
    file.kind === "folder" ? (
      <Folder className="file-folder" />
    ) : file.mime.startsWith("image/") ? (
      <Image />
    ) : file.mime.startsWith("audio/") ? (
      <Music />
    ) : (
      <FileText />
    );
  return (
    <div
      className="files-app split-app"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files.length)
          void importFiles(e.dataTransfer.files, folder);
      }}
    >
      <aside className="app-sidebar">
        <div className="sidebar-label">FAVOURITES</div>
        {[
          { id: "home", name: "All files", icon: Home },
          { id: "recent", name: "Recents", icon: Clock },
          { id: "star", name: "Favourites", icon: Star },
          { id: "trash", name: "Recycle bin", icon: Trash2 },
        ].map((v) => (
          <button
            key={v.id}
            className={
              section === v.id && (v.id !== "home" || !folder) ? "selected" : ""
            }
            onClick={() => {
              setSection(v.id);
              setFolder(null);
              setSelected([]);
              setQ("");
              setError("");
            }}
          >
            <v.icon size={17} />
            {v.name}
          </button>
        ))}
        <div className="sidebar-label">YOUR FOLDERS</div>
        {s.files
          .filter((f) => f.kind === "folder" && !f.parent && !f.trash)
          .map((f) => (
            <button
              key={f.id}
              className={folder === f.id ? "selected" : ""}
              onClick={() => {
                navigate(f.id);
              }}
            >
              <Folder size={17} />
              {f.name}
            </button>
          ))}
        <div className="sidebar-bottom">
          <HardDrive size={17} />
          <span>
            On this browser
            <small>{(size / 1024 / 1024).toFixed(2)} MB of virtual files</small>
          </span>
        </div>
      </aside>
      <main className="app-main">
        <div className="app-toolbar">
          <button
            aria-label="Parent folder"
            disabled={!folder}
            onClick={() => {
              navigate(s.files.find((f) => f.id === folder)?.parent ?? null);
            }}
          >
            <ChevronLeft size={17} />
          </button>
          <strong>
            {section === "home"
              ? current
              : section === "star"
                ? "Favourites"
                : section === "trash"
                  ? "Recycle bin"
                  : "Recents"}
          </strong>
          <span className="spacer" />
          <label className="compact-search">
            <Search size={16} />
            <input
              aria-label="Search files"
              placeholder="Search files"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          {!phone && (
            <select
              className="files-sort"
              aria-label="Sort files"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
            >
              <option value="name">Name</option>
              <option value="modified">Modified</option>
              <option value="size">Size</option>
            </select>
          )}
          <button
            aria-label="Grid view"
            onClick={() => setView("grid")}
            className={view === "grid" ? "active" : ""}
          >
            <LayoutGrid size={17} />
          </button>
          <button
            aria-label="List view"
            onClick={() => setView("list")}
            className={view === "list" ? "active" : ""}
          >
            <List size={17} />
          </button>
        </div>
        {!phone && section === "home" && (
          <nav className="file-breadcrumbs" aria-label="File path">
            <button
              onClick={() => navigate(null)}
              aria-current={!folder ? "page" : undefined}
            >
              <Home size={14} /> All files
            </button>
            {path.map((item) => (
              <span key={item.id}>
                <ChevronRight size={13} />
                <button
                  onClick={() => navigate(item.id)}
                  aria-current={folder === item.id ? "page" : undefined}
                >
                  {item.name}
                </button>
              </span>
            ))}
          </nav>
        )}
        <div className="file-actions">
          <button
            className={
              phone
                ? "phone-file-preview-action"
                : "desktop-file-preview-action"
            }
            aria-label="Preview selected file"
            disabled={
              selected.length !== 1 ||
              s.files.find((f) => f.id === selected[0])?.kind !== "file"
            }
            onClick={() => setPreview(selected[0])}
          >
            <Eye size={15} />
            Open
          </button>
          <button
            disabled={section === "trash"}
            onClick={() => setDialog({ kind: "folder", name: "" })}
          >
            <Plus size={15} />
            Folder
          </button>
          <button
            disabled={section === "trash"}
            onClick={() => setDialog({ kind: "file", name: "" })}
          >
            <FileText size={15} />
            File
          </button>
          <button
            disabled={section === "trash"}
            onClick={() => upload.current?.click()}
          >
            <Upload size={15} />
            Upload
          </button>
          <button
            disabled={!selected.length}
            onClick={() => (clipboard = { ids: selected, cut: false })}
            title="Copy"
          >
            <Copy size={15} />
          </button>
          <button
            disabled={!selected.length}
            onClick={() => (clipboard = { ids: selected, cut: true })}
            title="Cut"
          >
            <Scissors size={15} />
          </button>
          <button onClick={paste} title="Paste">
            <Clipboard size={15} />
          </button>
          <button
            disabled={selected.length !== 1}
            title="Rename"
            onClick={() =>
              setDialog({
                kind: "rename",
                name: s.files.find((f) => f.id === selected[0])?.name || "",
              })
            }
          >
            <Edit3 size={15} />
          </button>
          <button
            disabled={!selected.length}
            title="Move to recycle bin"
            onClick={() => {
              selected.forEach((id) => s.deleteFile(id));
              setSelected([]);
            }}
          >
            <Trash2 size={15} />
          </button>
          <input
            ref={upload}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) void importFiles(e.target.files, folder);
              e.target.value = "";
            }}
          />
        </div>
        {error && <p className="error">{error}</p>}
        <div className={"file-grid " + (view === "list" ? "file-list" : "")}>
          {visible.map((file) => (
            <button
              key={file.id}
              className={
                "file-item " + (selected.includes(file.id) ? "selected" : "")
              }
              draggable
              onDragStart={(e) =>
                e.dataTransfer.setData("text/pixelos-file", file.id)
              }
              onDragOver={(e) => {
                if (file.kind === "folder") e.preventDefault();
              }}
              onDrop={(e) => {
                const id = e.dataTransfer.getData("text/pixelos-file");
                if (id && file.kind === "folder") {
                  e.stopPropagation();
                  e.preventDefault();
                  run(() => s.moveFile(id, file.id));
                }
              }}
              onClick={(e) => {
                if (phone && file.kind === "folder") {
                  open(file);
                  return;
                }
                setSelected((prev) =>
                  e.shiftKey && prev.length
                    ? (() => {
                        const from = visible.findIndex(
                          (v) => v.id === prev[prev.length - 1],
                        );
                        const to = visible.findIndex((v) => v.id === file.id);
                        return from < 0
                          ? [file.id]
                          : visible
                              .slice(Math.min(from, to), Math.max(from, to) + 1)
                              .map((v) => v.id);
                      })()
                    : e.ctrlKey || e.metaKey
                      ? prev.includes(file.id)
                        ? prev.filter((id) => id !== file.id)
                        : [...prev, file.id]
                      : [file.id],
                );
              }}
              onDoubleClick={() => open(file)}
              onKeyDown={(e) => {
                if (e.key === "Enter") open(file);
                if (e.key === " " && file.kind === "file" && !phone) {
                  e.preventDefault();
                  setPreview(file.id);
                }
              }}
            >
              {file.mime.startsWith("image/") &&
              file.content.startsWith("data:image/") ? (
                <img src={file.content} alt="" />
              ) : (
                icon(file)
              )}
              <span>{file.name}</span>
              {view === "list" && (
                <small>
                  {file.kind === "folder"
                    ? "Folder"
                    : new Blob([file.content]).size.toLocaleString() +
                      " B"}{" "}
                  · {new Date(file.modified).toLocaleDateString()}
                </small>
              )}
              <span
                className="file-star"
                onClick={(e) => {
                  e.stopPropagation();
                  s.updateFile(file.id, { star: !file.star });
                }}
              >
                <Star size={13} fill={file.star ? "currentColor" : "none"} />
              </span>
            </button>
          ))}
          {!visible.length && (
            <div className="empty">
              <Folder size={38} />
              <h3>{q ? "Nothing found" : "This folder is empty."}</h3>
              <p>
                {section === "trash"
                  ? "Deleted files will appear here."
                  : "Drop files here or use Upload to get started."}
              </p>
            </div>
          )}
        </div>
        <footer className="app-status">
          <span>{visible.length} items</span>
          <span>{selected.length} selected</span>
          {section === "trash" && selected.length > 0 && (
            <>
              <button
                onClick={() => {
                  const ids = new Set(selected);
                  let count = 0;
                  while (count !== ids.size) {
                    count = ids.size;
                    s.files
                      .filter((f) => f.parent && ids.has(f.parent))
                      .forEach((f) => ids.add(f.id));
                  }
                  // Restoring a child alone should not leave it hidden inside a trashed folder.
                  // If recovering just a child, restore its ancestors too so it stays reachable.
                  for (const id of selected) {
                    let parent = s.files.find((f) => f.id === id)?.parent;
                    while (parent && !ids.has(parent)) {
                      ids.add(parent);
                      parent = s.files.find((f) => f.id === parent)?.parent;
                    }
                  }
                  const restoring = s.files.filter((f) => ids.has(f.id));
                  const conflict = restoring.find((f) =>
                    s.files.some(
                      (other) =>
                        other.id !== f.id &&
                        other.parent === f.parent &&
                        other.name === f.name &&
                        (!other.trash || ids.has(other.id)),
                    ),
                  );
                  if (conflict) {
                    setError(
                      "A live item or another selected item already has the name " +
                        conflict.name +
                        ". Rename it before restoring.",
                    );
                    return;
                  }
                  ids.forEach((id) => s.updateFile(id, { trash: false }));
                  setSelected([]);
                  setError("");
                }}
              >
                Restore selected
              </button>
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Permanently delete selected files and their contents?",
                    )
                  ) {
                    selected.forEach((id) => s.deleteFile(id, true));
                    setSelected([]);
                  }
                }}
              >
                Delete permanently
              </button>
            </>
          )}
        </footer>
      </main>
      {dialog && (
        <div className="app-modal">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => {
                if (dialog.kind === "rename")
                  s.updateFile(selected[0], { name: dialog.name });
                else
                  s.addFile({
                    name: dialog.name,
                    parent: folder,
                    kind: dialog.kind,
                  });
                setDialog(null);
              });
            }}
          >
            <h3>
              {dialog.kind === "rename" ? "Rename item" : "New " + dialog.kind}
            </h3>
            <input
              autoFocus
              required
              aria-label="Item name"
              placeholder="Name"
              value={dialog.name}
              onChange={(e) => setDialog({ ...dialog, name: e.target.value })}
            />
            {error && <p className="error">{error}</p>}
            <div>
              <button
                type="button"
                onClick={() => {
                  setDialog(null);
                  setError("");
                }}
              >
                Cancel
              </button>
              <button className="primary">Save</button>
            </div>
          </form>
        </div>
      )}
      {f && (
        <div className="app-modal">
          <section className="file-preview">
            <header>
              <strong>{f.name}</strong>
              <span className="spacer" />
              <button
                aria-label="Download file"
                onClick={async () =>
                  download(
                    f.name,
                    f.content.startsWith("data:")
                      ? await (await fetch(f.content)).blob()
                      : f.content,
                    f.mime,
                  )
                }
              >
                <Download size={17} />
              </button>
              <button
                aria-label="Close preview"
                onClick={() => setPreview(null)}
              >
                <X size={18} />
              </button>
            </header>
            {f.mime.startsWith("image/") ? (
              <img src={f.content} alt={f.name} />
            ) : f.mime.startsWith("audio/") ? (
              <audio src={f.content} controls />
            ) : f.content.startsWith("data:") ? (
              <p>
                Binary file. Download to open with a compatible application.
              </p>
            ) : (
              <textarea
                aria-label="File contents"
                value={f.content}
                onChange={(e) =>
                  s.updateFile(f.id, { content: e.target.value })
                }
              />
            )}
            <small>Changes save automatically · browser-local storage</small>
          </section>
        </div>
      )}
    </div>
  );
}
