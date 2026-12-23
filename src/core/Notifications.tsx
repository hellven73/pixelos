import { useState } from "react";
import { Bell, CheckCheck, Focus, X } from "lucide-react";
import { useOS } from "./store";
import { AppIcon } from "./Icon";
import { appById } from "./registry";
import type { Notice } from "./types";

export function markRead(id?: string) {
  useOS.setState((s) => ({
    notices: s.notices.map((n) =>
      !id || n.id === id ? { ...n, read: true } : n,
    ),
  }));
}

export function NotificationCentre({ close }: { close: () => void }) {
  const s = useOS();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const unread = s.notices.filter((n) => !n.read).length;
  const notices = s.notices.filter((n) => !unreadOnly || !n.read);
  const today = new Date().toDateString();
  const groups: [string, Notice[]][] = [
    ["Today", notices.filter((n) => new Date(n.time).toDateString() === today)],
    [
      "Earlier",
      notices.filter((n) => new Date(n.time).toDateString() !== today),
    ],
  ];
  return (
    <section
      className="notification-centre floating-panel notification-v41"
      aria-label="Notification centre"
    >
      <div className="notification-heading">
        <div>
          <h2>Notifications</h2>
          <small>{unread ? unread + " unread" : "You're up to date"}</small>
        </div>
        <button aria-label="Close notification centre" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <button
        className="notification-focus"
        aria-pressed={s.settings.dnd}
        onClick={() => s.pref({ dnd: !s.settings.dnd })}
      >
        <Focus size={18} />
        <span>
          Focus mode
          <small>{s.settings.dnd ? "Banners paused" : "Banners enabled"}</small>
        </span>
        <span className={"mini-switch " + (s.settings.dnd ? "on" : "")} />
      </button>
      <div className="notification-filter">
        <div className="notification-tabs">
          <button
            aria-pressed={!unreadOnly}
            onClick={() => setUnreadOnly(false)}
          >
            All
          </button>
          <button aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>
            Unread
          </button>
        </div>
        <button
          onClick={() => markRead()}
          disabled={!unread}
          title="Mark all as read"
          aria-label="Mark all as read"
        >
          <CheckCheck size={17} />
        </button>
        <button
          onClick={() => useOS.setState({ notices: [] })}
          disabled={!s.notices.length}
        >
          Clear all
        </button>
      </div>
      {!notices.length && (
        <div className="empty">
          <Bell size={30} />
          <h3>{unreadOnly ? "No unread notifications" : "No notifications"}</h3>
          <p>Reminders appear while PixelOS is open.</p>
        </div>
      )}
      {groups.map(
        ([label, items]) =>
          items.length > 0 && (
            <div className="notification-group" key={label}>
              <h3>{label}</h3>
              {Array.from(
                items.reduce((map, n) => {
                  const group = map.get(n.app);
                  if (group) group.count += 1;
                  else map.set(n.app, { notice: n, count: 1 });
                  return map;
                }, new Map<string, { notice: Notice; count: number }>()),
              ).map(([key, group]) => {
                const n = group.notice;
                return (
                <article className={!n.read ? "unread" : ""} key={key}>
                  <div className="notification-meta">
                    {n.action ? (
                      <AppIcon id={n.action} size={24} />
                    ) : (
                      <Bell size={20} />
                    )}
                    <small>
                      {n.app} ·{" "}
                      {new Date(n.time).toLocaleTimeString(undefined, {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                    {!n.read && (
                      <span className="unread-dot" aria-label="Unread" />
                    )}
                    <button
                      aria-label="Dismiss notification"
                      onClick={() =>
                        useOS.setState((st) => ({
                          notices: st.notices.filter((v) => v.id !== n.id),
                        }))
                      }
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <strong>
                    {n.title}
                    {group.count > 1 && (
                      <span className="notification-count">
                        +{group.count - 1} more from {n.app}
                      </span>
                    )}
                  </strong>
                  <p>{n.body}{group.count > 1 ? ` · ${group.count} notifications grouped` : ""}</p>
                  <div className="notification-actions">
                    {n.action && (
                      <button
                        onClick={() => {
                          markRead(n.id);
                          s.open(n.action!);
                          close();
                        }}
                      >
                        Open {appById(n.action).short}
                      </button>
                    )}
                    {!n.read && (
                      <button onClick={() => markRead(n.id)}>
                        Mark as read
                      </button>
                    )}
                  </div>
                </article>
                );
              })}
            </div>
          ),
      )}
    </section>
  );
}

export function NotificationBanner({
  notice,
  onDismiss,
  onOpen,
}: {
  notice: Notice;
  onDismiss: () => void;
  onOpen: () => void;
}) {
  const s = useOS();
  return (
    <aside
      className="notification-toast pixel-notification-banner"
      role="region"
      aria-label="Notification banner"
    >
      <div className="px-banner-header">
        {notice.action ? (
          <AppIcon id={notice.action} size={25} />
        ) : (
          <AppIcon id="settings" size={25} />
        )}
        <span>{notice.app}</span>
        <button
          aria-label="Pause notification banners"
          title="Enable Focus mode"
          onClick={() => {
            s.pref({ dnd: true });
            onDismiss();
          }}
        >
          <Focus size={16} />
        </button>
        <button aria-label="Dismiss banner" onClick={onDismiss}>
          <X size={17} />
        </button>
      </div>
      <button className="px-banner-content" onClick={onOpen}>
        <strong>{notice.title}</strong>
        <p>{notice.body}</p>
      </button>
    </aside>
  );
}
