"use strict";
const $ = (s, p = document) => p.querySelector(s),
  all = (s, p = document) => [...p.querySelectorAll(s)];
function el(tag, parent, cls = "", html = "") {
  let e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  parent?.append(e);
  return e;
}
function btn(p, label, action, cls = "") {
  let b = el("button", p, cls);
  b.textContent = label;
  b.onclick = action;
  return b;
}
function field(p, placeholder, value = "", type = "text", cls = "") {
  let e = el("input", p, cls);
  e.type = type;
  e.placeholder = placeholder;
  e.ariaLabel = placeholder;
  e.value = value;
  return e;
}
function select(p, opts, chosen, action) {
  let e = el("select", p);
  for (let v of opts) e.add(new Option(v, v));
  e.value = chosen;
  e.onchange = () => action(e.value);
  return e;
}
function split(p) {
  let box = el("div", p, "split");
  return [el("aside", box), el("div", box)];
}
function title(p, t) {
  el("h2", p).textContent = t;
}
function para(p, t) {
  el("p", p).textContent = t;
}
function esc(t) {
  return String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const apps = {},
  running = new Map(),
  overlay = $("#overlay"),
  dock = $("#dock");
let active = "",
  level = 1,
  timer,
  profile = "Personal",
  people = ["Personal"],
  volatile = false;
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem("PixelDesktop:" + k)) ?? f;
  } catch {
    volatile = true;
    return f;
  }
}
function write(k, v) {
  try {
    localStorage.setItem("PixelDesktop:" + k, JSON.stringify(v));
    return true;
  } catch {
    volatile = true;
    toast("Storage unavailable or full. Export your work before closing.");
    return false;
  }
}
people = read("profiles", people);
profile = read("active", people[0]);
function fresh() {
  let files = [
    "Desktop",
    "Documents",
    "Pictures",
    "Downloads",
    "Music",
    "Movies",
  ].map((name) => ({
    id: name,
    parent: "Home",
    name,
    folder: true,
    fixed: true,
  }));
  for (let name of ["Projects", "Screenshots"])
    files.push({ name, id: name, parent: "Desktop", folder: true });
  files.push({
    name: "Welcome.txt",
    id: "intro",
    parent: "Desktop",
    text: "Welcome to PixelOS!\n\nOpen Apps in the Dock to see every application. Use the menu at the top right to search.\n\nDrag files into a folder, import files in Finder or open the System Guide.",
  });
  return {
    files,
    settings: { size: 51, brightness: 100, volume: 70, wall: 0 },
    alerts: [
      "PixelOS Desktop • New window controls, local profiles and shared files are ready.",
    ],
  };
}
let data = read("user:" + profile, fresh()),
  prefs = data.settings;
let pending;
function save() {
  clearTimeout(pending);
  pending = null;
  return write("user:" + profile, data);
}
function saveSoon() {
  clearTimeout(pending);
  pending = setTimeout(save, 260);
}
addEventListener("pagehide", () => {
  if (pending) save();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && pending) save();
});
function switchUser(name) {
  if (!save()) return;
  if (!people.includes(name)) {
    people.push(name);
    if (!write("profiles", people)) return;
  }
  if (write("active", name)) parent.location.reload();
}
function toast(t) {
  const b = $("#toast");
  b.hidden = false;
  b.textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => (b.hidden = true), 3500);
  b.onclick = () => (b.hidden = true);
}
function notify(t) {
  data.alerts.unshift(t);
  data.alerts.length = Math.min(30, data.alerts.length);
  save();
  if (!prefs.focus) toast(t);
}
function update() {
  all(".win").forEach((e) =>
    e.classList.toggle("front", e.dataset.name === active),
  );
  $("#current").textContent = active || "PixelOS";
  all("#dock button").forEach((e) =>
    e.classList.toggle("running", running.has(e.ariaLabel)),
  );
}
function focusApp(n) {
  let w = running.get(n);
  active = n;
  if (w) {
    w.hidden = false;
    w.style.zIndex = ++level;
  }
  update();
}
function nextWindow() {
  focusApp(
    [...running]
      .filter(([, w]) => !w.hidden)
      .sort((a, b) => b[1].style.zIndex - a[1].style.zIndex)[0]?.[0] || "",
  );
}
function closeApp(n = active) {
  let w = running.get(n);
  if (!w) return;
  w.cleanup?.();
  w.remove();
  running.delete(n);
  nextWindow();
}
function mini(n = active) {
  let w = running.get(n);
  if (!w) return;
  if (
    !prefs.still &&
    w.animate &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    let a = w.animate(
      [
        { opacity: 1 },
        { opacity: 0, transform: "translateY(40vh) scale(.15)" },
      ],
      { duration: 175 },
    );
    a.onfinish = () => {
      w.hidden = true;
      nextWindow();
    };
  } else {
    w.hidden = true;
    nextWindow();
  }
}
function zoom(n = active) {
  running.get(n)?.classList.toggle("max");
}
function confine(w) {
  w.style.left =
    Math.max(0, Math.min(w.offsetLeft, innerWidth - w.offsetWidth)) + "px";
  w.style.top =
    Math.max(31, Math.min(w.offsetTop, innerHeight - w.offsetHeight)) + "px";
}
function launch(n, arg) {
  hide();
  if (!apps[n]) return;
  let w = running.get(n);
  if (w && arg === undefined) {
    focusApp(n);
    return;
  }
  if (w) closeApp(n);
  w = el("section", $("#windows"), "win");
  w.dataset.name = n;
  w.ariaLabel = n;
  let [width, height] = apps[n].size || [710, 472],
    shift = (running.size % 6) * 19;
  Object.assign(w.style, {
    width: Math.min(width, innerWidth - 16) + "px",
    height: Math.min(height, innerHeight - 128) + "px",
    left: Math.max(6, (innerWidth - width) / 2 + shift) + "px",
    top: Math.max(36, (innerHeight - height) / 2 - 18 + shift) + "px",
  });
  running.set(n, w);
  let top = el("div", w, "title");
  for (let [t, l, fn] of [
    ["×", "Close", closeApp],
    ["−", "Minimize", mini],
    ["↗", "Zoom", zoom],
  ])
    btn(top, t, () => fn(n)).title = l;
  el("b", top).textContent = n;
  let body = el("div", w, "body");
  w.onpointerdown = () => {
    hide();
    if (active !== n) focusApp(n);
  };
  top.ondblclick = (e) => {
    if (!e.target.closest("button")) zoom(n);
  };
  top.onpointerdown = (e) => {
    if (e.target.closest("button") || w.classList.contains("max")) return;
    let x = e.clientX - w.offsetLeft,
      y = e.clientY - w.offsetTop;
    top.setPointerCapture(e.pointerId);
    top.onpointermove = (a) => {
      w.style.left =
        Math.max(0, Math.min(innerWidth - w.offsetWidth, a.clientX - x)) + "px";
      w.style.top =
        Math.max(31, Math.min(innerHeight - 55, a.clientY - y)) + "px";
    };
    top.onlostpointercapture = () => (top.onpointermove = null);
  };
  confine(w);
  focusApp(n);
  try {
    apps[n](body, arg, w);
  } catch (e) {
    para(body, e.message);
    console.error(e);
  }
}
addEventListener("resize", () =>
  running.forEach((w) => {
    if (!w.hidden) confine(w);
  }),
);
function hide() {
  overlay.hidden = true;
  overlay.replaceChildren();
}
function popup(x = innerWidth - 300, y = 36, cls = "") {
  hide();
  overlay.style.width = "";
  overlay.className = cls;
  overlay.hidden = false;
  overlay.style.left =
    Math.max(4, Math.min(x, innerWidth - overlay.offsetWidth - 6)) + "px";
  overlay.style.top = Math.max(4, y) + "px";
  return overlay;
}
addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#overlay")) hide();
});
function download(name, uri) {
  let a = document.createElement("a");
  a.href = uri;
  a.download = name;
  a.click();
}
function exportText(name, text) {
  let url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  download(name, url);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function pick(accept, fn, multiple = false) {
  let e = document.createElement("input");
  e.type = "file";
  e.accept = accept;
  e.multiple = multiple;
  e.onchange = () => {
    for (let f of e.files) fn(f);
  };
  e.click();
}
function readFile(f, fn, mode = "readAsDataURL") {
  let r = new FileReader();
  r.onload = () => fn(r.result);
  r.onerror = () => toast("Could not read file");
  r[mode](f);
}
