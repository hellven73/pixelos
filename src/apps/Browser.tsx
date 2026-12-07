import { useState } from "react";
import {
  Globe,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Star,
  ExternalLink,
  Search,
  History,
  Shield,
} from "lucide-react";
import {
  browserTarget,
  githubLaunchUrl,
  requiresExternalBrowser,
} from "../core/links";
import { useOS, uid } from "../core/store";
export default function Browser() {
  const s = useOS();
  const [tabs, setTabs] = useState([{ id: uid(), stack: [""], index: 0 }]);
  const [active, setActive] = useState<string>(tabs[0].id);
  const [input, setInput] = useState("");
  const [revision, setRevision] = useState(0);
  const [history, setHistory] = useState(false);
  const tab = tabs.find((t) => t.id === active) || tabs[0];
  const url = tab.stack[tab.index];
  const externalSearch = url ? browserTarget(url)?.search : false;
  const [externalFallback, setExternalFallback] = useState<
    Record<string, boolean>
  >({});
  function go(raw: string) {
    const target = browserTarget(raw);
    if (!target) return;
    const url = target.url;
    if (target.search || requiresExternalBrowser(url))
      window.open(url, "_blank", "noopener,noreferrer");
    setTabs((ts) =>
      ts.map((t) =>
        t.id === tab.id
          ? {
              ...t,
              stack: [...t.stack.slice(0, t.index + 1), url],
              index: t.index + 1,
            }
          : t,
      ),
    );
    setInput(url);
    useOS.setState({
      history: [url, ...s.history.filter((u) => u !== url)].slice(0, 200),
    });
    setHistory(false);
  }
  function switchTab(id: string) {
    setActive(id);
    const t = tabs.find((t) => t.id === id)!;
    setInput(t.stack[t.index]);
  }
  return (
    <div className="browser-app">
      <div className="browser-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={t.id === active ? "selected" : ""}
            onClick={() => switchTab(t.id)}
          >
            <Globe size={13} />
            <span>
              {t.stack[t.index]
                ? new URL(t.stack[t.index]).hostname
                : "New tab"}
            </span>
            <span
              role="button"
              aria-label="Close tab"
              onClick={(e) => {
                e.stopPropagation();
                if (tabs.length === 1) {
                  setTabs([{ id: t.id, stack: [""], index: 0 }]);
                  setInput("");
                } else {
                  setTabs((ts) => ts.filter((v) => v.id !== t.id));
                  if (active === t.id)
                    switchTab(tabs.find((v) => v.id !== t.id)!.id);
                }
              }}
            >
              <X size={13} />
            </span>
          </button>
        ))}
        <button
          title="New tab"
          onClick={() => {
            const t = { id: uid(), stack: [""], index: 0 };
            setTabs((ts) => [...ts, t]);
            setActive(t.id);
            setInput("");
          }}
        >
          <Plus size={16} />
        </button>
      </div>
      <form
        className="browser-bar"
        onSubmit={(e) => {
          e.preventDefault();
          go(input);
        }}
      >
        <button
          type="button"
          aria-label="Back"
          disabled={tab.index === 0}
          onClick={() => {
            setInput(tab.stack[tab.index - 1]);
            setTabs((ts) =>
              ts.map((t) =>
                t.id === tab.id ? { ...t, index: t.index - 1 } : t,
              ),
            );
          }}
        >
          <ChevronLeft size={17} />
        </button>
        <button
          type="button"
          aria-label="Forward"
          disabled={tab.index === tab.stack.length - 1}
          onClick={() => {
            setInput(tab.stack[tab.index + 1]);
            setTabs((ts) =>
              ts.map((t) =>
                t.id === tab.id ? { ...t, index: t.index + 1 } : t,
              ),
            );
          }}
        >
          <ChevronRight size={17} />
        </button>
        <button
          type="button"
          aria-label="Refresh page"
          onClick={() => setRevision((v) => v + 1)}
        >
          <RotateCw size={15} />
        </button>
        <div className="address-input">
          <Shield size={14} />
          <input
            aria-label="Address bar"
            placeholder="Search or enter a website"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="button"
            title="Bookmark page"
            disabled={!url}
            onClick={() =>
              useOS.setState({
                bookmarks: s.bookmarks.includes(url)
                  ? s.bookmarks.filter((u) => u !== url)
                  : [...s.bookmarks, url],
              })
            }
          >
            <Star
              size={15}
              fill={s.bookmarks.includes(url) ? "currentColor" : "none"}
            />
          </button>
        </div>
        <button
          type="button"
          title="History"
          onClick={() => setHistory(!history)}
        >
          <History size={17} />
        </button>
        {url && (
          <a
            title="Open in browser"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={16} />
          </a>
        )}
      </form>
      {history ? (
        <div className="browser-history">
          <h2>Browsing history</h2>
          <button onClick={() => useOS.setState({ history: [] })}>
            Clear history
          </button>
          {s.history.map((u) => (
            <button key={u} onClick={() => go(u)}>
              <Globe size={16} />
              {u}
            </button>
          ))}
        </div>
      ) : url &&
        (externalSearch ||
          requiresExternalBrowser(url) ||
          externalFallback[url]) ? (
        <div className="browser-external-page">
          <ExternalLink size={38} />
          <h2>
            {externalSearch
              ? "Your search, out in the open."
              : "Open this page in your browser."}
          </h2>
          <p>
            {externalSearch
              ? "Search providers can block embedded results. Open your results in a normal browser tab."
              : "This website may block embedded browsing. Your normal browser can open the page directly."}
          </p>
          <a
            className="primary"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={16} />
            {externalSearch ? "Open search results" : "Open website"}
          </a>
          <small>
            If a tab did not open, use the button above. Your browser may have
            blocked the popup.
          </small>
          <small>{url}</small>
        </div>
      ) : url ? (
        <>
          <div className="embed-notice">
            <Globe size={14} />
            <span>
              Some websites block embedding. Use the external browser for
              sign-in or a blocked page.
            </span>
            <a href={url} target="_blank" rel="noopener noreferrer">
              Open externally <ExternalLink size={13} />
            </a>
          </div>
          <button
            className="browser-embed-help"
            onClick={() => setExternalFallback((v) => ({ ...v, [url]: true }))}
          >
            Page not loading? Open it outside PixelOS
          </button>
          <iframe
            key={tab.id + revision + url}
            title="Embedded website"
            src={url}
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
            referrerPolicy="no-referrer"
          />
        </>
      ) : (
        <div className="browser-new-tab">
          <div className="eyebrow">A WINDOW TO EVERYTHING</div>
          <h1>Where to next?</h1>
          <form
            className="browser-search"
            onSubmit={(e) => {
              e.preventDefault();
              go(input);
            }}
          >
            <Search size={20} />
            <input
              aria-label="New tab search"
              placeholder="Search the web or enter a URL"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <kbd>↵</kbd>
          </form>
          <div className="bookmark-grid">
            {s.bookmarks.map((u) => (
              <div key={u}>
                <button onClick={() => go(u)}>
                  <span>
                    <Globe size={24} />
                  </span>
                  {u.startsWith("https://hellven73.github.io/pixel/")
                    ? "PixelArcade"
                    : new URL(u).hostname.replace("www.", "")}
                </button>
                <button
                  className="bookmark-remove"
                  title="Remove bookmark"
                  onClick={() =>
                    useOS.setState({
                      bookmarks: s.bookmarks.filter((v) => v !== u),
                    })
                  }
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <button
              onClick={() => {
                const u = prompt("Bookmark URL (https://…)");
                if (u)
                  try {
                    const url = new URL(u);
                    if (url.protocol !== "https:" && url.protocol !== "http:")
                      throw Error();
                    useOS.setState({
                      bookmarks: [
                        ...new Set([...s.bookmarks, githubLaunchUrl(url.href)]),
                      ],
                    });
                  } catch {
                    s.notify(
                      "Invalid bookmark",
                      "Use a complete HTTP or HTTPS address.",
                    );
                  }
              }}
            >
              <span>
                <Plus size={24} />
              </span>
              Add shortcut
            </button>
          </div>
          <p>
            Search opens Google. Websites keep their own security and embedding
            rules.
          </p>
        </div>
      )}
    </div>
  );
}
