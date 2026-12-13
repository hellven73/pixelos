import { useEffect, useRef, useState } from "react";
import { ExternalLink, Globe, Plus, Trash2 } from "lucide-react";
import { useExperience, websiteUrl } from "../core/experience";
import { uid } from "../core/store";
export default function Websites({ payload }: { payload?: string }) {
  const x = useExperience();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [active, setActive] = useState(payload || "");
  const [message, setMessage] = useState("");
  const app = x.websites.find((a) => a.id === active);
  return (
    <div className="websites-app premium-app">
      <span className="eyebrow">YOUR WEB, CONNECTED</span>
      <h1>Website applications</h1>
      <p className="muted">
        Register your own HTTPS shortcuts. Websites open in your browser so
        their sign-in and security policies work normally.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const href = websiteUrl(url);
          if (!href) {
            setMessage(
              "Use an HTTPS address with no credentials. ChatGPT-hosted apps are not supported.",
            );
            return;
          }
          const id = uid();
          x.patch({
            websites: [
              ...x.websites,
              {
                id,
                name: name.trim() || new URL(href).hostname,
                url: href,
                color: "#b69aff",
              },
            ],
          });
          setActive(id);
          setName("");
          setUrl("");
          setMessage("Added to your application library.");
        }}
      >
        <input
          aria-label="Website app name"
          placeholder="App name"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          aria-label="Website app URL"
          placeholder="https://example.com"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
        <button className="primary" type="submit">
          <Plus size={16} />
          Add app
        </button>
      </form>
      <p role="status">{message}</p>
      <div className="website-list">
        {x.websites.map((a) => (
          <article key={a.id}>
            <Globe size={24} />
            <div>
              <strong>{a.name}</strong>
              <small>{new URL(a.url).hostname}</small>
            </div>
            <a href={a.url} target="_blank" rel="noopener noreferrer">
              Open
              <ExternalLink size={15} />
            </a>
            <button
              aria-label={`Remove ${a.name}`}
              onClick={() =>
                x.patch({ websites: x.websites.filter((w) => w.id !== a.id) })
              }
            >
              <Trash2 size={15} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
