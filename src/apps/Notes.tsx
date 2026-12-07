import { useState } from "react";
import {
  Plus,
  ChevronLeft,
  Search,
  Pin,
  Trash2,
  Download,
  Eye,
  PenLine,
  Folder,
  CheckSquare,
  Heading1,
  Bold,
  Italic,
  List,
} from "lucide-react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { useOS, uid, download } from "../core/store";
export default function Notes({ payload }: { payload?: string }) {
  const s = useOS();
  const [selected, setSelected] = useState<string | undefined>(
    payload || s.notes[0]?.id,
  );
  const [query, setQuery] = useState("");
  const [mobileEditor, setMobileEditor] = useState(!!payload);
  const [preview, setPreview] = useState(false);
  const note = s.notes.find((n) => n.id === selected);
  const list = s.notes
    .filter((n) =>
      (n.title + " " + n.body + " " + n.folder)
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.modified - a.modified,
    );
  const edit = (patch: Partial<NonNullable<typeof note>>) => {
    if (note) s.saveNote({ ...note, ...patch, modified: Date.now() });
  };
  return (
    <div
      className={
        "notes-app split-app " + (mobileEditor ? "phone-note-editing" : "")
      }
    >
      <aside className="notes-list">
        <header>
          <strong>Your notes</strong>
          <button
            aria-label="New note"
            onClick={() => {
              const id = uid();
              s.saveNote({
                id,
                title: "Untitled note",
                body: "",
                folder: "Personal",
                pinned: false,
                modified: Date.now(),
              });
              setSelected(id);
              setMobileEditor(true);
              setPreview(false);
            }}
          >
            <Plus size={18} />
          </button>
        </header>
        <label className="search-field">
          <Search size={15} />
          <input
            placeholder="Search your thoughts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {list.map((n) => (
          <button
            key={n.id}
            className={"note-row " + (selected === n.id ? "selected" : "")}
            onClick={() => {
              setSelected(n.id);
              setMobileEditor(true);
            }}
          >
            <strong>
              {n.pinned && <Pin size={12} />} {n.title || "Untitled note"}
            </strong>
            <small>
              {n.body.replace(/[#*\-\[\]]/g, "").slice(0, 65) ||
                "A fresh page…"}
            </small>
            <span>
              {n.folder} · {new Date(n.modified).toLocaleDateString()}
            </span>
          </button>
        ))}
      </aside>
      <main className="note-main">
        {note ? (
          <>
            <div className="app-toolbar">
              <button
                className="phone-note-back"
                aria-label="Back to notes"
                onClick={() => setMobileEditor(false)}
              >
                <ChevronLeft size={18} />
                Notes
              </button>
              <span className="autosave">
                <span />
                Saved locally
              </span>
              <span className="spacer" />
              <button
                title="Pin note"
                className={note.pinned ? "active" : ""}
                onClick={() => edit({ pinned: !note.pinned })}
              >
                <Pin size={16} />
              </button>
              <button
                title="Export Markdown"
                onClick={() =>
                  download(
                    (note.title || "note") + ".md",
                    "# " + note.title + "\n\n" + note.body,
                  )
                }
              >
                <Download size={16} />
              </button>
              <button
                title={preview ? "Edit note" : "Preview Markdown"}
                onClick={() => setPreview(!preview)}
              >
                {preview ? <PenLine size={16} /> : <Eye size={16} />}
              </button>
              <button
                title="Delete note"
                onClick={() => {
                  if (
                    confirm(
                      "Delete this note? Export first if you want to keep it.",
                    )
                  ) {
                    useOS.setState({
                      notes: s.notes.filter((n) => n.id !== note.id),
                    });
                    setSelected(s.notes.find((n) => n.id !== note.id)?.id);
                  }
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="note-page">
              <label className="note-folder">
                <Folder size={14} />
                <input
                  aria-label="Note folder"
                  value={note.folder}
                  onChange={(e) => edit({ folder: e.target.value })}
                />
              </label>
              <input
                className="note-title"
                aria-label="Note title"
                value={note.title}
                placeholder="Untitled note"
                onChange={(e) => edit({ title: e.target.value })}
              />
              <p className="note-date">
                {new Date(note.modified).toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              {!preview && (
                <div className="format-toolbar">
                  {[
                    { label: "Heading", icon: Heading1, text: "\n## " },
                    { label: "Bold", icon: Bold, text: "**bold**" },
                    { label: "Italic", icon: Italic, text: "*italic*" },
                    { label: "List", icon: List, text: "\n- " },
                    { label: "Checklist", icon: CheckSquare, text: "\n- [ ] " },
                  ].map((t) => (
                    <button
                      key={t.label}
                      title={t.label}
                      onClick={() => edit({ body: note.body + t.text })}
                    >
                      <t.icon size={16} />
                    </button>
                  ))}
                  <small>Markdown</small>
                </div>
              )}
              {preview ? (
                <article
                  className="markdown"
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(
                      marked.parse(note.body, { async: false }) as string,
                    ),
                  }}
                />
              ) : (
                <textarea
                  className="note-editor"
                  aria-label="Note body"
                  placeholder="A thought, an idea, a little possibility…"
                  value={note.body}
                  onChange={(e) => edit({ body: e.target.value })}
                />
              )}
            </div>
            <footer className="app-status">
              <span>
                {note.body.trim().split(/\s+/).filter(Boolean).length} words
              </span>
              <span>{note.body.length} characters · automatic saving</span>
            </footer>
          </>
        ) : (
          <div className="empty">
            <PenLine size={36} />
            <h3>Your next thought starts here.</h3>
            <p>Create a note with the + button.</p>
          </div>
        )}
      </main>
    </div>
  );
}
