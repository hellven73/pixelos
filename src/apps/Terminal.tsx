import { useState, useRef, useEffect } from "react";
import { useOS } from "../core/store";
import { runCommand, pathOf } from "../core/terminal";
export default function Terminal() {
  const name = useOS((s) => s.settings.name);
  const [cwd, setCwd] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([
    "PixelOS virtual terminal 1.0",
    "Sandboxed workspace · no physical disk or shell access.",
    "Type 'help' to find your way around.\n",
  ]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [pos, setPos] = useState(0);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [lines]);
  return (
    <div
      className="terminal-app"
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a"))
          (e.currentTarget.querySelector("input") as HTMLInputElement)?.focus();
      }}
    >
      <div className="terminal-heading">
        <span className="terminal-dot" /> virtual session{" "}
        <span className="spacer" /> bash-like · sandbox
      </div>
      <pre>{lines.join("\n")}</pre>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const result = runCommand(input, cwd);
          setLines((l) =>
            result.clear
              ? []
              : [
                  ...l,
                  `${name.toLowerCase()}@pixelos ${pathOf(cwd)} % ${input}`,
                  result.output,
                ],
          );
          setCwd(result.cwd);
          setHistory((h) => [input, ...h]);
          setPos(-1);
          setInput("");
        }}
      >
        <label htmlFor="terminal-input">
          {name.toLowerCase()}@pixelos <span>{pathOf(cwd)}</span> %
        </label>
        <input
          id="terminal-input"
          aria-label="Terminal command"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              e.preventDefault();
              const n = Math.min(history.length - 1, pos + 1);
              setPos(n);
              setInput(history[n] || "");
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              const n = Math.max(-1, pos - 1);
              setPos(n);
              setInput(history[n] || "");
            }
            if (e.ctrlKey && e.key === "l") {
              e.preventDefault();
              setLines([]);
            }
          }}
        />
      </form>
      <div ref={end} />
    </div>
  );
}
