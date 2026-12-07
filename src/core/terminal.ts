import { useOS } from "./store";
import { apps } from "./registry";
export const pathOf = (id: string | null): string => {
  if (!id) return "/";
  const f = useOS.getState().files.find((f) => f.id === id);
  return f ? pathOf(f.parent).replace(/\/$/, "") + "/" + f.name : "/";
};
export function resolve(
  path: string,
  cwd: string | null,
): string | null | undefined {
  if (path === "/") return null;
  let id = path.startsWith("/") ? null : cwd;
  for (const part of path.split("/").filter(Boolean)) {
    if (part === ".") continue;
    if (part === "..") {
      id = useOS.getState().files.find((f) => f.id === id)?.parent ?? null;
      continue;
    }
    const f = useOS
      .getState()
      .files.find((f) => f.parent === id && f.name === part && !f.trash);
    if (!f) return undefined;
    id = f.id;
  }
  return id;
}
export function runCommand(
  line: string,
  cwd: string | null,
): { output: string; cwd: string | null; clear?: boolean } {
  const parts =
    line
      .match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)
      ?.map((t) => t.replace(/^["']|["']$/g, "")) || [];
  const [cmd, ...args] = parts;
  const s = useOS.getState();
  const done = (output = "") => ({ output, cwd });
  const file = (path: string) =>
    s.files.find((f) => f.id === resolve(path, cwd));
  try {
    switch (cmd) {
      case undefined:
        return done();
      case "help":
        return done(
          "Sandboxed virtual terminal. No shell, network commands or physical disk access.\n\nhelp · ls [path] · cd [path] · pwd · mkdir NAME · touch NAME\ncat FILE · echo TEXT [> FILE] · rm PATH · cp SOURCE DEST\nmv SOURCE DEST · date · whoami · neofetch · open APP · clear\n\nUse quotes for names containing spaces. Deleted items go to Trash.",
        );
      case "clear":
        return { ...done(), clear: true };
      case "pwd":
        return done(pathOf(cwd));
      case "whoami":
        return done(s.settings.name);
      case "date":
        return done(new Date().toString());
      case "neofetch":
        return done(
          `PIXEL OS\n────────────\nUser: ${s.settings.name}\nEnvironment: Browser sandbox\nStorage: IndexedDB\nFiles: ${s.files.filter((f) => !f.trash).length}\nTheme: ${s.settings.theme}\nDesktop: ${s.desktop + 1}\nArchitecture: Web / React + TypeScript`,
        );
      case "ls": {
        const id = args[0] ? resolve(args[0], cwd) : cwd;
        if (id === undefined) throw Error("Directory not found");
        return done(
          s.files
            .filter((f) => f.parent === id && !f.trash)
            .map((f) => f.name + (f.kind === "folder" ? "/" : ""))
            .join("\n") || "(empty)",
        );
      }
      case "cd": {
        const id = resolve(args[0] || "/", cwd);
        if (
          id === undefined ||
          (id !== null && s.files.find((f) => f.id === id)?.kind !== "folder")
        )
          throw Error("Directory not found");
        return { output: "", cwd: id };
      }
      case "mkdir":
      case "touch": {
        if (!args[0]) throw Error("Name required");
        const name = args[0].split("/").pop()!;
        const parent = args[0].includes("/")
          ? resolve(args[0].slice(0, -name.length) || "/", cwd)
          : cwd;
        if (parent === undefined) throw Error("Parent not found");
        if (parent && s.files.find((f) => f.id === parent)?.kind !== "folder")
          throw Error("Parent must be a folder");
        s.addFile({ name, parent, kind: cmd === "mkdir" ? "folder" : "file" });
        return done();
      }
      case "cat": {
        const f = file(args[0]);
        if (!f || f.kind === "folder") throw Error("File not found");
        return done(
          f.content.startsWith("data:") ? "(binary file)" : f.content,
        );
      }
      case "echo": {
        const index = args.indexOf(">");
        if (index >= 0) {
          const target = args[index + 1];
          if (!target) throw Error("Filename required");
          const content = args.slice(0, index).join(" ");
          const f = file(target);
          if (f) {
            if (f.kind === "folder") throw Error("Destination is a folder");
            s.updateFile(f.id, { content });
          } else {
            const name = target.split("/").pop()!;
            const parent = target.includes("/")
              ? resolve(target.slice(0, -name.length) || "/", cwd)
              : cwd;
            if (parent === undefined) throw Error("Parent not found");
            s.addFile({ name, parent, kind: "file", content });
          }
          return done();
        }
        return done(args.join(" "));
      }
      case "rm": {
        const f = file(args[0]);
        if (!f) throw Error("File not found");
        s.deleteFile(f.id);
        return done("Moved to Trash.");
      }
      case "cp":
      case "mv": {
        const f = file(args[0]);
        if (!f || !args[1]) throw Error("Source and destination required");
        const dest = file(args[1]);
        if (cmd === "cp" && f.kind === "folder")
          throw Error("Folder copy is available in Files.");
        if (dest?.kind === "folder") {
          if (cmd === "mv") s.moveFile(f.id, dest.id);
          else
            s.addFile({ ...f, id: undefined, name: f.name, parent: dest.id });
          return done();
        }
        if (resolve(args[1], cwd) !== undefined)
          throw Error("Destination exists");
        const name = args[1].split("/").pop()!;
        const parent = args[1].includes("/")
          ? resolve(args[1].slice(0, -name.length) || "/", cwd)
          : cwd;
        if (parent === undefined) throw Error("Parent not found");
        if (cmd === "mv") {
          s.moveFile(f.id, parent);
          s.updateFile(f.id, { name });
        } else s.addFile({ ...f, id: undefined, name, parent });
        return done();
      }
      case "open": {
        const app = apps.find(
          (a) =>
            a.id === args[0]?.toLowerCase() ||
            a.name.toLowerCase() === args[0]?.toLowerCase(),
        );
        if (!app) throw Error("Unknown application");
        s.open(app.id);
        return done(`Opened ${app.name}`);
      }
      default:
        throw Error(`Command not found: ${cmd}. Type help.`);
    }
  } catch (e) {
    return done("Error: " + (e as Error).message);
  }
}
