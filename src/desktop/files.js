const file = (id) => data.files.find((f) => f.id === id);
const children = (id) => data.files.filter((f) => f.parent === id);
function within(id, parent) {
  while (id) {
    if (id === parent) return true;
    id = file(id)?.parent;
  }
  return false;
}
function refreshFiles() {
  save();
  desktopFiles();
  for (let w of running.values()) w.refresh?.();
}
function unique(name, parent, except) {
  let base = name,
    i = 1;
  while (children(parent).some((f) => f.name === name && f !== except))
    name = base + " " + ++i;
  return name;
}
function create(name, parent, extra = {}) {
  if (!name?.trim() || !file(parent)?.folder || within(parent, "Trash")) return;
  let f = {
    name: unique(name.trim(), parent),
    id: uid(),
    parent,
    text: "",
    ...extra,
  };
  data.files.push(f);
  if (!volatile && !save()) {
    data.files.pop();
    volatile = false;
    return;
  }
  refreshFiles();
  return f;
}
function move(f, id) {
  if (
    !f ||
    f.fixed ||
    within(id, f.id) ||
    f.parent === id ||
    (!file(id)?.folder && id !== "Trash")
  )
    return;
  if (id === "Trash") f.old = f.parent;
  f.parent = id;
  f.name = unique(f.name, id, f);
  refreshFiles();
}
function importFile(f, parent = "Downloads") {
  if (f.size > 1800000)
    return toast(
      "Finder imports up to 1.8 MB per file. Use the media apps for larger files.",
    );
  let plain = /^text\//.test(f.type) || /\.(txt|md|json|csv)$/i.test(f.name);
  readFile(
    f,
    (v) => {
      create(f.name, parent, plain ? { text: v } : { url: v, type: f.type });
    },
    plain ? "readAsText" : "readAsDataURL",
  );
}
function dropZone(e, id) {
  e.ondragover = (a) => {
    a.preventDefault();
    a.stopPropagation();
    e.style.outline = "2px solid #399aff";
  };
  e.ondragleave = () => (e.style.outline = "");
  e.ondrop = (a) => {
    a.preventDefault();
    a.stopPropagation();
    e.style.outline = "";
    let d = a.dataTransfer;
    move(file(d.getData("pixel-file")), id);
    if (id !== "Trash") for (let f of d.files) importFile(f, id);
  };
}
function view(f) {
  if (f.folder) launch("Finder", f.id);
  else if (!f.url) launch("TextEdit", f.id);
  else if (f.type.startsWith("image/")) launch("Preview", f.id);
  else if (f.type.startsWith("audio/")) launch("Music", f.id);
  else if (f.type.startsWith("video/")) launch("Movies", f.id);
  else download(f.name, f.url);
}
function fileMenu(e, f) {
  e.preventDefault();
  e.stopPropagation();
  let p = popup(e.clientX, Math.min(innerHeight - 260, e.clientY));
  function item(t, a) {
    btn(p, t, () => {
      hide();
      a();
    });
  }
  if (within(f.id, "Trash")) {
    item("Restore", () =>
      move(f, file(f.old) && !within(f.old, "Trash") ? f.old : "Documents"),
    );
    return;
  }
  item("Open", () => view(f));
  if (!f.folder)
    item("Download", () =>
      f.url ? download(f.name, f.url) : exportText(f.name, f.text),
    );
  if (f.fixed) return;
  item("Rename", () => {
    let t = prompt("Name", f.name)?.trim();
    if (t) {
      f.name = unique(t, f.parent, f);
      refreshFiles();
    }
  });
  if (!f.folder)
    item("Duplicate", () =>
      create(f.name, f.parent, { text: f.text, url: f.url, type: f.type }),
    );
  item(f.parent === "Desktop" ? "Move to Documents" : "Move to Desktop", () =>
    move(f, f.parent === "Desktop" ? "Documents" : "Desktop"),
  );
  item("Move to Trash", () => move(f, "Trash"));
}
function tile(p, f, action = () => view(f)) {
  let b = btn(p, "", action, "file");
  b.innerHTML =
    icon(f.folder ? "Folder" : "Document") + "<span>" + esc(f.name) + "</span>";
  if (f.url?.startsWith("data:image/")) {
    let img = new Image();
    img.width = 58;
    img.src = f.url;
    b.firstChild.replaceWith(img);
  }
  b.draggable = !f.fixed;
  b.ondragstart = (e) => e.dataTransfer.setData("pixel-file", f.id);
  if (f.folder) dropZone(b, f.id);
  b.oncontextmenu = (e) => fileMenu(e, f);
}
function desktopFiles() {
  let items = $("#items");
  items.replaceChildren();
  children("Desktop").forEach((f) => tile(items, f));
}
apps.Finder = (p, arg, w) => {
  let dir = arg || "Home",
    history = [],
    list = false;
  let [side, right] = split(p);
  right.className = "stack";
  let tools = el("div", right, "tools"),
    grid = el("div", right, "pad fill grid");
  function go(id) {
    history.push(dir);
    dir = id;
    search.value = "";
    draw();
  }
  btn(tools, "‹", () => {
    dir = history.pop() || "Home";
    draw();
  }).title = "Back";
  btn(tools, "↑", () => go(file(dir)?.parent || "Home")).title = "Parent";
  let heading = el("b", tools);
  btn(tools, "☷", () => {
    list = !list;
    draw();
  }).title = "Toggle list view";
  let search = field(tools, "Search", "", "search", "spacer");
  search.style.width = "85px";
  search.oninput = () => draw();
  let foot = el("div", right, "tools");
  function draw() {
    if (
      dir !== "Trash" &&
      ((!file(dir) && dir !== "Home") || within(dir, "Trash"))
    )
      dir = "Home";
    side.replaceChildren();
    grid.replaceChildren();
    foot.replaceChildren();
    for (let id of ["Home", ...children("Home").map((f) => f.id), "Trash"]) {
      let b = btn(side, id, () => go(id), id === dir ? "selected" : "");
      const mark = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      mark.setAttribute("viewBox", "0 0 24 24");
      mark.setAttribute("aria-hidden", "true");
      mark.style.cssText =
        "width:17px;vertical-align:middle;margin-right:7px;color:" +
        (id === dir ? "white" : "var(--blue)");
      const folderSymbols = {
        Home: "M3 11L12 3L21 11V21H15V14H9V21H3Z",
        Desktop: "M2 4H22V17H2ZM12 17V21M7 21H17",
        Documents: "M5 2H14L19 7V22H5ZM14 2V7H19M8 12H16M8 16H16",
        Pictures: "M2 4H22V20H2ZM2 17L8 10L15 18L19 13L22 16M16 8H17",
        Downloads: "M12 3V16M6 10L12 16L18 10M3 16V21H21V16",
        Music: "M8 18V6L20 3V15M8 18a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3",
        Movies: "M2 5H22V19H2ZM10 9L15 12L10 15Z",
        Trash: "M3 6H21M9 3H15M5 6L6 21H18L19 6M10 10V17M14 10V17",
      };
      mark.innerHTML = line(folderSymbols[id], "currentColor", 1.8);
      b.prepend(mark);
      if (id !== "Home") dropZone(b, id);
    }
    heading.textContent = file(dir)?.name || dir;
    grid.className = "pad fill " + (list ? "list" : "grid");
    let files = children(dir).filter((f) =>
      f.name.toLowerCase().includes(search.value.toLowerCase()),
    );
    for (let f of files) {
      const action = () =>
        dir === "Trash"
          ? move(
              f,
              file(f.old) && !within(f.old, "Trash") ? f.old : "Documents",
            )
          : f.folder
            ? go(f.id)
            : view(f);
      tile(grid, f, action);
      if (list) {
        let b = grid.lastChild;
        b.style.display = "flex";
        b.style.flexDirection = "row";
        b.firstChild.style.width = "26px";
      }
    }
    if (!files.length) para(grid, search.value ? "No results" : "No items");
    if (dir !== "Home") dropZone(grid, dir);
    else {
      grid.ondrop = null;
      grid.ondragover = null;
    }
    if (dir === "Trash") {
      btn(foot, "Empty Trash", () => {
        if (confirm("Permanently delete items?")) {
          data.files = data.files.filter((f) => !within(f.id, "Trash"));
          refreshFiles();
        }
      });
      el("small", foot).textContent = "Click an item to restore";
    } else if (dir !== "Home") {
      btn(foot, "New Folder", () =>
        create(prompt("Folder name"), dir, { folder: true }),
      );
      btn(foot, "New File", () => {
        let f = create(prompt("File name", "Untitled.txt"), dir);
        if (f) view(f);
      });
      btn(foot, "Import", () => pick("", (f) => importFile(f, dir), true));
    }
    el("small", foot).textContent =
      files.length + (files.length === 1 ? " item" : " items");
  }
  w.refresh = draw;
  draw();
};
apps.Trash = (p) => {
  p.className += " pad list";
  title(p, "Trash");
  btn(p, "Manage in Finder", () => launch("Finder", "Trash"), "primary");
  let box = el("div", p);
  function draw() {
    box.replaceChildren();
    if (!children("Trash").length) para(box, "Trash is empty.");
    for (let f of children("Trash"))
      btn(box, "Restore " + f.name, () => {
        move(f, file(f.old) && !within(f.old, "Trash") ? f.old : "Documents");
        draw();
      });
  }
  draw();
  p.parentNode.refresh = draw;
};
apps.TextEdit = (p, id, w) => {
  let f = file(id),
    box = el("div", p, "stack"),
    tools = el("div", box, "tools"),
    name = field(tools, "Name", f?.name || "Untitled.txt", "text", "spacer"),
    text = el("textarea", box, "fill");
  text.value = f?.text ?? data.draft ?? "";
  function storeDoc() {
    if (!f || !file(f.id))
      f = create(name.value, "Documents", { text: text.value });
    else {
      f.text = text.value;
      f.name = unique(name.value.trim() || f.name, f.parent, f);
      refreshFiles();
    }
    if (f) {
      name.value = f.name;
      data.draft = "";
      save();
    }
  }
  text.oninput = () => {
    if (f) {
      f.text = text.value;
    } else data.draft = text.value;
    saveSoon();
  };
  btn(
    tools,
    "Save",
    () => {
      storeDoc();
      if (f) toast("Saved " + f.name);
    },
    "primary",
  );
  btn(tools, "Export", () => exportText(name.value, text.value));
  btn(tools, "New", () => {
    if (text.value) storeDoc();
    f = null;
    name.value = "Untitled.txt";
    text.value = "";
    data.draft = "";
    save();
  });
  w.save = storeDoc;
  text.focus();
};
apps.Terminal = (p) => {
  let dir = "Documents";
  p.style.cssText =
    "background:#11141a;color:#d1ffdc;padding:13px;font:14px monospace";
  let log = el("pre", p),
    input = field(p, "Enter a command");
  input.style.cssText =
    "background:transparent;color:inherit;width:100%;outline:none";
  log.textContent = "PixelOS local shell. Type help for commands.\n";
  let history = [],
    idx = 0;
  input.onkeydown = (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      idx = Math.max(
        0,
        Math.min(history.length, idx + (e.key === "ArrowUp" ? -1 : 1)),
      );
      input.value = history[idx] || "";
      return;
    }
    if (e.key !== "Enter") return;
    let raw = input.value.trim(),
      [cmd, ...parts] = raw.split(" "),
      name = parts.join(" "),
      f = children(dir).find((x) => x.name === name),
      out = "";
    history.push(raw);
    idx = history.length;
    input.value = "";
    log.textContent +=
      profile + "@PixelOS " + (file(dir)?.name || dir) + " % " + raw + "\n";
    switch (cmd) {
      case "help":
        out =
          "ls, pwd, cd <folder>, cd .., cat <file>, touch, mkdir, open <file or app>, echo, date, whoami, clear";
        break;
      case "clear":
        log.textContent = "";
        break;
      case "ls":
        out = children(dir)
          .map((x) => x.name + (x.folder ? "/" : ""))
          .join("  ");
        break;
      case "pwd": {
        let id = dir;
        while (file(id)) {
          out = "/" + file(id).name + out;
          id = file(id).parent;
        }
        out = "/Home" + out;
        break;
      }
      case "cd":
        if (name === "..") dir = file(dir)?.parent || "Home";
        else if (f?.folder) dir = f.id;
        else out = "No such directory";
        break;
      case "cat":
        out = f?.text ?? "No text file";
        break;
      case "mkdir":
      case "touch":
        if (!create(name, dir, { folder: cmd === "mkdir" }))
          out = "Choose a subfolder and enter a name";
        break;
      case "open":
        if (f) view(f);
        else if (Object.hasOwn(apps, name)) launch(name);
        else out = "Unknown item";
        break;
      case "date":
        out = new Date().toString();
        break;
      case "echo":
        out = name;
        break;
      case "whoami":
        out = profile;
        break;
      default:
        out = "Unknown command";
    }
    if (out) log.textContent += out + "\n";
    input.scrollIntoView({ block: "nearest" });
  };
  input.focus();
  p.onclick = () => input.focus();
};
