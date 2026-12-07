import {
  Command,
  Search,
  ArrowUpRight,
  Keyboard,
  Shield,
  HardDrive,
  Plus,
  Check,
  Code2,
} from "lucide-react";
import { useOS } from "../core/store";
import { AppIcon } from "../core/Icon";
export default function Welcome() {
  const s = useOS();
  return (
    <div className="welcome-app">
      <aside className="welcome-art">
        <div className="brand-symbol">
          <Command size={50} strokeWidth={1.3} />
        </div>
        <div className="art-orbit one" />
        <div className="art-orbit two" />
        <span>
          PIXEL OS
          <br />
          <small>DESIGNED FOR POSSIBILITY.</small>
        </span>
      </aside>
      <main className="welcome-main">
        <div className="eyebrow">WELCOME TO YOUR NEXT CHAPTER</div>
        <h1>
          A little space.
          <br />
          For everything.
        </h1>
        <p>
          Your ideas, your projects, your favourite corners of the internet.
          Together in a desktop that feels like you.
        </p>
        <button
          className="primary"
          onClick={() => dispatchEvent(new Event("pixelos-search"))}
        >
          <Search size={16} />
          Find your flow <kbd>⌘ K</kbd>
        </button>
        <div className="welcome-shortcuts">
          {(["files", "notes", "code", "arcade"] as const).map((id) => (
            <button key={id} onClick={() => s.open(id)}>
              <AppIcon id={id} size={39} />
              <span>
                {id === "files"
                  ? "Your files"
                  : id === "notes"
                    ? "A new thought"
                    : id === "code"
                      ? "Make something"
                      : "Take a break"}
              </span>
              <ArrowUpRight size={14} />
            </button>
          ))}
        </div>
        <div className="welcome-foot">
          <Shield size={14} />
          <span>Local first. Yours by default.</span>
          <button onClick={() => s.open("settings", "Shortcuts")}>
            <Keyboard size={15} /> Shortcuts
          </button>
        </div>
      </main>
    </div>
  );
}
